import React, { useEffect, useRef, useImperativeHandle } from 'react';
import {
  Map as MapGL,
  NavigationControl,
  Marker,
  Popup,
  LngLatBounds,
  type Point,
  type FilterSpecification,
  type LayerSpecification,
  type LngLat,
  type ExpressionSpecification,
} from 'maplibre-gl';
import { WORLD_MAP_VIEWS, type WorldMapView } from './worldMapViews';
import styles from './WorldMap.module.css';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Feature, FeatureCollection, GeoJsonProperties, Geometry, LineString, Position } from 'geojson';

const NOTHING_FILTER: FilterSpecification = ['==', ['get', 'country'], ''];

// Sedem barv, ker podatki Natural Earth (mapColor 1–7) sosednjim državam dodelijo različne barve
const COUNTRY_PALETTE = ['#4bd472', '#da0468', '#d22a04', '#3807dc', '#d89206', '#0e9fa4', '#6b8e23'] as const;
const DEFAULT_COUNTRY_COLOR = '#daa208';
const COUNTRY_FILL_COLOR: ExpressionSpecification = ['coalesce', ['get', 'color'], DEFAULT_COUNTRY_COLOR];
const COUNTRY_OUTLINE_COLOR = '#f5f5f5';

// Brez mapColor barvo določi ime države, zato je barva vedno ista
const colorForCountryName = (country: string) => {
  let hash = 0;
  for (const character of country) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  }
  return COUNTRY_PALETTE[hash % COUNTRY_PALETTE.length];
};

const getCountryColor = (properties: GeoJsonProperties | undefined) => {
  const mapColor = properties?.mapColor;
  if (typeof mapColor === 'number' && mapColor >= 1 && mapColor <= COUNTRY_PALETTE.length) {
    return COUNTRY_PALETTE[mapColor - 1];
  }
  return typeof properties?.country === 'string' ? colorForCountryName(properties.country) : DEFAULT_COUNTRY_COLOR;
};

const withCountryColors = (
  geojson: FeatureCollection<Geometry, GeoJsonProperties>,
): FeatureCollection<Geometry, GeoJsonProperties> => ({
  ...geojson,
  features: geojson.features.map((feature) => ({
    ...feature,
    properties: { ...feature.properties, color: getCountryColor(feature.properties) },
  })),
});

const DEFAULT_VIEW: WorldMapView = 'Europe';
const MIN_ZOOM = 1.2;

const ANSWER_LINE_SOURCE = 'answer-connector-source';
const ANSWER_LINE_LAYER = 'answer-connector-layer';
const ANSWER_SHAPE_SOURCE = 'answer-shape-source';
const ANSWER_SHAPE_FILL_LAYER = 'answer-shape-fill';
const ANSWER_SHAPE_LINE_LAYER = 'answer-shape-line';
const ANSWER_SHAPE_COLOR = '#1f4fd1';
const QUESTION_SHAPE_SOURCE = 'question-shape-source';
const QUESTION_SHAPE_FILL_LAYER = 'question-shape-fill';
const QUESTION_SHAPE_LINE_LAYER = 'question-shape-line';
const QUESTION_SHAPE_COLOR = '#f08c1a';

// Oblika pravilnega odgovora: območje (gorovje, otok) ali tok reke
export type WorldMapAnswerShape = Extract<
  Geometry,
  { type: 'Polygon' | 'MultiPolygon' | 'LineString' | 'MultiLineString' }
>;

const removeLayersAndSource = (map: MapGL, layerIds: string[], sourceId: string) => {
  for (const layerId of layerIds) {
    if (map.getLayer(layerId)) map.removeLayer(layerId);
  }
  if (map.getSource(sourceId)) map.removeSource(sourceId);
};

// Na širokem zaslonu je na levi plošča z vprašanjem, zato pustimo tam več prostora
const fitPadding = (map: MapGL, base: number) => {
  const isWide = map.getContainer().clientWidth > 900;
  return { top: base, bottom: base, right: base, left: isWide ? base + 340 : base };
};

const shapeBounds = (shape: WorldMapAnswerShape) => {
  const bounds = new LngLatBounds();
  const positions: Position[] =
    shape.type === 'LineString'
      ? shape.coordinates
      : shape.type === 'Polygon' || shape.type === 'MultiLineString'
        ? shape.coordinates.flat()
        : shape.coordinates.flat(2);
  for (const [lng, lat] of positions) {
    bounds.extend([lng, lat]);
  }
  return bounds;
};

export interface WorldMapRefHandle {
  flyToView: (view: WorldMapView) => void;
  remove: (r: Marker | Popup) => void;
  addMarker: (lngLat: LngLat) => Marker | null;
  addPopup: (lngLat: LngLat, content: string) => Popup | null;
  clear: () => void;
  highlightCountries: (countries: string[] | null) => void;
  showAnswerLocation: (lngLat: LngLat) => void;
  showAnswerShape: (shape: WorldMapAnswerShape) => void;
  // Območje, o katerem sprašuje vprašanje (npr. »Kateri podnebni tip prevladuje v označenem območju?«)
  highlightQuestionShape: (shape: WorldMapAnswerShape | null) => void;
  addDottedLine: (start: LngLat, end: LngLat) => void;

  addAnswerMarker: (lngLat: LngLat) => Marker | null;
  addAnswerPopup: (
    lngLat: LngLat,
    locationName: string,
    fact: string,
    distance: string,
    distanceTier: 'good' | 'medium' | 'far',
  ) => Popup | null;
}

export type WorldMapClickEvent = {
  country?: string;
  city?: string;
  point: Point;
  lngLat: LngLat;
};

export type WorldMapDisplay = {
  country?: boolean;
  city?: boolean;
  navigation?: boolean;
};

type MapProps = {
  display?: WorldMapDisplay;
  // Začetni pogled in pogled, na katerega se zemljevid vrne po vsakem vprašanju
  view?: WorldMapView;
  geojson: FeatureCollection<Geometry, GeoJsonProperties>;

  onLoaded?: () => void;
  onClick?: (data: WorldMapClickEvent) => void;
};

export type WorldMapProps = MapProps &
  Omit<React.ComponentProps<'div'>, keyof MapProps | 'ref'> & {
    ref?: React.Ref<WorldMapRefHandle>;
  };

const updateSymbolVisibility = (map: MapGL, layer: LayerSpecification) => {
  const id = layer.id;

  const shouldHide =
    layer.type === 'symbol' ||
    /^(road|tunnel|bridge|building|aeroway)/.test(id) ||
    /park|protected|national/i.test(id) ||
    id === 'boundary_3' ||
    [
      'landcover_grass',
      'landcover_ice',
      'landcover_wetland',
      'landcover_sand',
      'landuse_pitch',
      'landuse_track',
      'landuse_cemetery',
      'landuse_hospital',
      'landuse_school',
    ].includes(id);

  if (shouldHide) {
    map.setLayoutProperty(id, 'visibility', 'none');
  }
};

const ringArea = (ring: Position[]) =>
  Math.abs(
    ring.reduce((sum, [lng, lat], index) => {
      const [nextLng, nextLat] = ring[(index + 1) % ring.length];
      return sum + lng * nextLat - nextLng * lat;
    }, 0),
  ) / 2;

// Samo največji del države, da čezmorska ozemlja (npr. Francije) ne odmaknejo pogleda drugam
const countryBounds = (feature: Feature<Geometry, GeoJsonProperties>): LngLatBounds | null => {
  const { geometry } = feature;
  if (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon') {
    return null;
  }

  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  const mainland = polygons.reduce((largest, polygon) =>
    ringArea(polygon[0]) > ringArea(largest[0]) ? polygon : largest,
  );

  const bounds = new LngLatBounds();
  for (const [lng, lat] of mainland[0]) {
    bounds.extend([lng, lat]);
  }

  return bounds;
};

const pointInRing = (point: LngLat, ring: Position[]) => {
  let inside = false;

  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];

    if (
      (yi > point.lat) !== (yj > point.lat) &&
      point.lng < ((xj - xi) * (point.lat - yi)) / (yj - yi) + xi
    ) {
      inside = !inside;
    }
  }

  return inside;
};

const containsPoint = (
  feature: Feature<Geometry, GeoJsonProperties>,
  point: LngLat,
) => {
  const geometry = feature.geometry;

  if (geometry.type === 'Polygon') {
    return (
      pointInRing(point, geometry.coordinates[0]) &&
      !geometry.coordinates.slice(1).some((ring) => pointInRing(point, ring))
    );
  }

  if (geometry.type === 'MultiPolygon') {
    return geometry.coordinates.some(
      (polygon) =>
        pointInRing(point, polygon[0]) &&
        !polygon.slice(1).some((ring) => pointInRing(point, ring)),
    );
  }

  return false;
};

const createMap = (
  container: HTMLDivElement,
  { display, geojson, view = DEFAULT_VIEW }: MapProps,
): MapGL => {
  const map = new MapGL({
    container,
    style: 'https://tiles.openfreemap.org/styles/liberty',
    center: WORLD_MAP_VIEWS[view].center,
    zoom: WORLD_MAP_VIEWS[view].zoom,
    minZoom: MIN_ZOOM,
    // Strnjena navedba virov ne prekrije noge strani na telefonu
    attributionControl: { compact: true },
    maxZoom: 10,
    dragPan: true,
    scrollZoom: true,
    boxZoom: false,
    doubleClickZoom: false,
    keyboard: false,
    touchZoomRotate: false,
    dragRotate: false,
  });

  map.once('style.load', () => {
    map.setProjection({ type: 'globe' });
  });

  if (display?.navigation) {
    map.addControl(new NavigationControl(), 'top-right');
  }

  map.once('load', () => {
    map.getStyle().layers.forEach((layer) => {
      if (layer.type === 'symbol') {
        const isCityLayer = layer.id.includes('city');
        const isCountryLayer = layer.id.includes('country');

        if (isCityLayer || isCountryLayer) {
          map.setLayoutProperty(layer.id, 'text-font', ['Open Sans Regular', 'Arial Unicode MS Regular']);
        }
      }

      updateSymbolVisibility(map, layer);
    });

    if (map.getLayer('water')) {
      map.setPaintProperty('water', 'fill-color', '#b9ddf0bf');
    }

    map.addSource('data', {
      type: 'geojson',
      data: withCountryColors(geojson),
    });

    map.addLayer({
      id: 'data-layer',
      type: 'fill',
      source: 'data',
      paint: {
        'fill-color': COUNTRY_FILL_COLOR,
        'fill-opacity': 0.38,
      },
    }, 'water');

    map.addLayer({
      id: 'country-outlines',
      type: 'line',
      source: 'data',
      paint: {
        'line-color': COUNTRY_OUTLINE_COLOR,
        'line-width': 1.7,
        'line-opacity': 0.85,
      },
    });

    map.addLayer({
      id: 'highlight-fill',
      type: 'fill',
      source: 'data',
      filter: NOTHING_FILTER,
      paint: {
        'fill-color': COUNTRY_FILL_COLOR,
        'fill-opacity': 0.73,
      },
    });

    map.addLayer({
      id: 'highlight-line',
      type: 'line',
      source: 'data',
      filter: NOTHING_FILTER,
      paint: {
        'line-color': COUNTRY_OUTLINE_COLOR,
        'line-width': 3.7,
        'line-opacity': 0.95,
      },
    });
  });

  return map;
};

const WorldMap = ({ ref, ...props }: WorldMapProps) => {
  const { display, geojson, view = DEFAULT_VIEW, onClick, onLoaded, ...rest } = props;

  const mapContainer = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<MapGL>(null);
  const markers = useRef<Marker[]>([]);
  const popups = useRef<Popup[]>([]);
  const handlersRef = useRef({ onClick, onLoaded });
  const geojsonRef = useRef(geojson);
  const answerColorRef = useRef<string>(DEFAULT_COUNTRY_COLOR);
  const viewRef = useRef(view);

  const getAnswerColor = (lngLat: LngLat) => {
    const feature = geojsonRef.current.features.find((feature) =>
      containsPoint(feature, lngLat),
    );
    const color = getCountryColor(feature?.properties);
    answerColorRef.current = color;
    return color;
  };

  useEffect(() => {
    handlersRef.current.onClick = onClick;
    handlersRef.current.onLoaded = onLoaded;
    geojsonRef.current = geojson;
  }, [onClick, onLoaded, geojson]);

  useEffect(() => {
    viewRef.current = view;
    mapInstance.current?.easeTo({ ...WORLD_MAP_VIEWS[view], duration: 900 });
  }, [view]);

  useEffect(() => {
    if (mapContainer.current && !mapInstance.current) {
      const instance = createMap(mapContainer.current, { display, geojson, view });

      instance.on('idle', () => handlersRef.current.onLoaded?.());
      instance.on('click', (event) => {
        const features = instance.queryRenderedFeatures(event.point);
        const relevantFeatures = features.filter((feature) => feature.layer.id === 'data-layer');
        const clickedFeature =
          relevantFeatures.find((feature) => 'city' in feature.properties && 'country' in feature.properties) ??
          relevantFeatures.find((feature) => 'city' in feature.properties || 'country' in feature.properties);

        handlersRef.current.onClick?.({
          lngLat: event.lngLat,
          point: event.point,
          city: clickedFeature?.properties.city,
          country: clickedFeature?.properties.country,
        });
      });

      mapInstance.current = instance;
    }

    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      flyToView: (nextView) => {
        viewRef.current = nextView;
        mapInstance.current?.easeTo({ ...WORLD_MAP_VIEWS[nextView], duration: 900 });
      },
      remove: (element) => {
        if (element instanceof Marker) {
          markers.current = markers.current.filter((marker) => marker !== element);
        } else if (element instanceof Popup) {
          popups.current = popups.current.filter((popup) => popup !== element);
        }
        element.remove();
      },
      clear: () => {
        markers.current.forEach((marker) => marker.remove());
        popups.current.forEach((popup) => popup.remove());
        markers.current = [];
        popups.current = [];

        const map = mapInstance.current;

        if (map) {
          removeLayersAndSource(map, [ANSWER_LINE_LAYER], ANSWER_LINE_SOURCE);
          removeLayersAndSource(map, [ANSWER_SHAPE_FILL_LAYER, ANSWER_SHAPE_LINE_LAYER], ANSWER_SHAPE_SOURCE);
          removeLayersAndSource(map, [QUESTION_SHAPE_FILL_LAYER, QUESTION_SHAPE_LINE_LAYER], QUESTION_SHAPE_SOURCE);
        }

        if (map?.getLayer('highlight-fill')) {
          map.setFilter('highlight-fill', NOTHING_FILTER);
          map.setFilter('highlight-line', NOTHING_FILTER);
        }

        map?.easeTo({ ...WORLD_MAP_VIEWS[viewRef.current], duration: 650 });
      },
      showAnswerLocation: (lngLat: LngLat) => {
        const map = mapInstance.current;
        if (!map?.getLayer('highlight-fill')) return;

        const feature = geojsonRef.current.features.find((feature) =>
          containsPoint(feature, lngLat),
        );

        const country = feature?.properties?.country;
        getAnswerColor(lngLat);

        const filter: FilterSpecification =
          typeof country === 'string'
            ? ['==', ['get', 'country'], country]
            : NOTHING_FILTER;

        map.setFilter('highlight-fill', filter);
        map.setFilter('highlight-line', filter);

        map.easeTo({
          center: lngLat,
          zoom: Math.min(map.getZoom() + 0.45, 6),
          duration: 650,
        });
      },
      showAnswerShape: (shape) => {
        const map = mapInstance.current;
        if (!map) return;

        removeLayersAndSource(map, [ANSWER_SHAPE_FILL_LAYER, ANSWER_SHAPE_LINE_LAYER], ANSWER_SHAPE_SOURCE);
        answerColorRef.current = ANSWER_SHAPE_COLOR;
        map.addSource(ANSWER_SHAPE_SOURCE, {
          type: 'geojson',
          data: { type: 'Feature', properties: {}, geometry: shape },
        });

        const isArea = shape.type === 'Polygon' || shape.type === 'MultiPolygon';
        if (isArea) {
          map.addLayer({
            id: ANSWER_SHAPE_FILL_LAYER,
            type: 'fill',
            source: ANSWER_SHAPE_SOURCE,
            paint: { 'fill-color': ANSWER_SHAPE_COLOR, 'fill-opacity': 0.28 },
          });
        }
        // Pri območju je to obroba, pri reki pa debela črta, da je tok viden tudi na manjši povečavi
        map.addLayer({
          id: ANSWER_SHAPE_LINE_LAYER,
          type: 'line',
          source: ANSWER_SHAPE_SOURCE,
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': ANSWER_SHAPE_COLOR,
            'line-width': isArea ? 2 : 4.5,
            'line-opacity': 0.9,
          },
        });

        map.fitBounds(shapeBounds(shape), { padding: fitPadding(map, 90), maxZoom: 7, duration: 700 });
      },
      highlightQuestionShape: (shape) => {
        const map = mapInstance.current;
        if (!map) return;

        removeLayersAndSource(map, [QUESTION_SHAPE_FILL_LAYER, QUESTION_SHAPE_LINE_LAYER], QUESTION_SHAPE_SOURCE);
        if (!shape) return;

        map.addSource(QUESTION_SHAPE_SOURCE, {
          type: 'geojson',
          data: { type: 'Feature', properties: {}, geometry: shape },
        });
        map.addLayer({
          id: QUESTION_SHAPE_FILL_LAYER,
          type: 'fill',
          source: QUESTION_SHAPE_SOURCE,
          paint: { 'fill-color': QUESTION_SHAPE_COLOR, 'fill-opacity': 0.4 },
        });
        map.addLayer({
          id: QUESTION_SHAPE_LINE_LAYER,
          type: 'line',
          source: QUESTION_SHAPE_SOURCE,
          paint: { 'line-color': QUESTION_SHAPE_COLOR, 'line-width': 2.5, 'line-dasharray': [2, 1] },
        });
        map.fitBounds(shapeBounds(shape), { padding: fitPadding(map, 80), maxZoom: 6, duration: 700 });
      },
      addDottedLine: (start, end) => {
        const map = mapInstance.current;
        if (!map) return;
        const answerColor = getAnswerColor(end);

        if (map.getLayer(ANSWER_LINE_LAYER)) {
          map.removeLayer(ANSWER_LINE_LAYER);
        }
        if (map.getSource(ANSWER_LINE_SOURCE)) {
          map.removeSource(ANSWER_LINE_SOURCE);
        }

        const route: Feature<LineString, GeoJsonProperties> = {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: [
              [start.lng, start.lat],
              [end.lng, end.lat],
            ],
          },
        };

        map.addSource(ANSWER_LINE_SOURCE, {
          type: 'geojson',
          data: route,
        });

        map.addLayer({
          id: ANSWER_LINE_LAYER,
          type: 'line',
          source: ANSWER_LINE_SOURCE,
          layout: {
            'line-cap': 'round',
            'line-join': 'round',
          },
          paint: {
            'line-color': answerColor,
            'line-width': 2.5,
            'line-opacity': 0.95,
            'line-dasharray': [0.1, 1.5],
          },
        });
      },
      addAnswerMarker: (lngLat) => {
        const map = mapInstance.current;
        if (!map) return null;
        const answerColor = getAnswerColor(lngLat);

        const marker = new Marker({ color: answerColor })
          .setLngLat(lngLat)
          .addTo(map);

        markers.current.push(marker);
        return marker;
      },
      addAnswerPopup: (lngLat, locationName, fact, distance, distanceTier) => {
        const map = mapInstance.current;
        if (!map) return null;
        const answerColor = getAnswerColor(lngLat);

        const card = document.createElement('div');
        card.className = styles.answerPopup;

        const header = document.createElement('div');
        header.className = styles.answerPopupHeader;

        const titleGroup = document.createElement('div');
        titleGroup.className = styles.answerPopupTitleGroup;

        const dot = document.createElement('span');
        dot.className = styles.answerPopupDot;
        dot.style.backgroundColor = answerColor;

        const title = document.createElement('strong');
        title.className = styles.answerPopupTitle;
        title.textContent = locationName;

        titleGroup.append(dot, title);

        const distanceLabel = document.createElement('span');
        distanceLabel.className = `${styles.answerPopupDistance} ${styles[`answerPopupDistance_${distanceTier}`]}`;
        distanceLabel.textContent = distance;

        header.append(titleGroup, distanceLabel);

        const eyebrow = document.createElement('div');
        eyebrow.className = styles.answerPopupEyebrow;
        eyebrow.style.color = answerColor;
        eyebrow.textContent = 'ALI VEŠ?';

        const factText = document.createElement('p');
        factText.className = styles.answerPopupFact;
        factText.textContent = fact;

        card.append(header, eyebrow, factText);

        const popup = new Popup({
          closeButton: false,
          closeOnClick: false,
          closeOnMove: false,
          anchor: 'left',
          offset: [14, 0],
          maxWidth: '340px',
          className: styles.answerPopupRoot,
        })
          .setLngLat(lngLat)
          .setDOMContent(card)
          .addTo(map);

        popups.current.push(popup);
        return popup;
      },
      highlightCountries: (countries) => {
        const map = mapInstance.current;
        if (!map?.getLayer('highlight-fill')) return;

        const filter: FilterSpecification = countries
          ? ['in', ['get', 'country'], ['literal', countries]]
          : NOTHING_FILTER;

        map.setFilter('highlight-fill', filter);
        map.setFilter('highlight-line', filter);

        if (!countries) {
          return;
        }

        const bounds = new LngLatBounds();

        for (const feature of geojsonRef.current.features) {
          if (countries.includes(feature.properties?.country)) {
            const featureBounds = countryBounds(feature);
            if (featureBounds) bounds.extend(featureBounds);
          }
        }

        if (!bounds.isEmpty()) {
          map.easeTo({
            center: bounds.getCenter(),
            zoom: Math.min(map.getZoom() + 0.65, 6),
            duration: 600,
          });
        }
      },
      addPopup: (lngLat, content) => {
        if (!mapInstance.current) {
          return null;
        }

        const popup = new Popup({ closeButton: false, closeOnClick: false, closeOnMove: false })
          .setLngLat(lngLat)
          .setText(content)
          .addTo(mapInstance.current);
          
        const popupElement = popup.getElement();
        popupElement.addEventListener('mouseenter', () => {
          popupElement.style.zIndex = '10';
        });
        popupElement.addEventListener('mouseleave', () => {
          popupElement.style.zIndex = '';
        });

        popups.current.push(popup);
        return popup;
      },
      addMarker: (lngLat) => {
        if (!mapInstance.current) {
          return null;
        }

        const marker = new Marker().setLngLat(lngLat).addTo(mapInstance.current);
        markers.current.push(marker);
        return marker;
      },
    }),
    [],
  );

  return <div {...rest} ref={mapContainer} />;
};

export type { WorldMapView } from './worldMapViews';
export default WorldMap;
