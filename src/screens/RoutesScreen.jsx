import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert, Platform, StatusBar, Linking, Animated,
} from 'react-native';
import MapView, { Marker, Polyline, Callout } from 'react-native-maps';
import { COLORS } from '../utils/colors';

const BASE_URL = Platform.OS === 'android'
  ? 'http://10.0.2.2:8000'
  : 'http://127.0.0.1:8000';

// ─── Transport modes ──────────────────────────────────────────────────────────
const TRANSPORT_MODES = [
  { key: 'driving', label: 'Drive',  emoji: '🚗' },
  { key: 'walking', label: 'Walk',   emoji: '🚶' },
  { key: 'cycling', label: 'Cycle',  emoji: '🚴' },
];

// ─── Marker helpers ───────────────────────────────────────────────────────────
const markerColor = (index, total) => {
  if (index === 0)           return '#22C55E';   // green  = start
  if (index === total - 1)   return COLORS.primary; // primary = end
  return '#F59E0B';                               // amber  = mid
};

const markerLabel = (index, total) => {
  if (index === 0)         return 'S';
  if (index === total - 1) return 'E';
  return String(index);
};

// ─── Map marker ───────────────────────────────────────────────────────────────
const StopMarker = ({ index, total }) => (
  <View style={mkSt.wrap}>
    <View style={[mkSt.circle, { backgroundColor: markerColor(index, total) }]}>
      <Text style={mkSt.label}>{markerLabel(index, total)}</Text>
    </View>
    <View style={[mkSt.pin, { borderTopColor: markerColor(index, total) }]} />
  </View>
);

const mkSt = StyleSheet.create({
  wrap:   { alignItems: 'center' },
  circle: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: '#fff', shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 4, elevation: 6 },
  label:  { fontSize: 12, fontWeight: '900', color: '#fff' },
  pin:    { width: 0, height: 0, borderLeftWidth: 6, borderRightWidth: 6, borderTopWidth: 8, borderLeftColor: 'transparent', borderRightColor: 'transparent', marginTop: -1 },
});

// ─── Stat pill ─────────────────────────────────────────────────────────────
const StatPill = ({ icon, value, label, color }) => (
  <View style={[statSt.pill, color && { borderTopColor: color, borderTopWidth: 3 }]}>
    <Text style={statSt.icon}>{icon}</Text>
    <Text style={[statSt.value, color && { color }]}>{value}</Text>
    <Text style={statSt.label}>{label}</Text>
  </View>
);

const statSt = StyleSheet.create({
  pill:  { flex: 1, alignItems: 'center', paddingVertical: 14, backgroundColor: '#fff', borderRadius: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  icon:  { fontSize: 18, marginBottom: 4 },
  value: { fontSize: 20, fontWeight: '900', color: '#1A1A2E', letterSpacing: -0.5 },
  label: { fontSize: 11, color: '#7A7A9D', marginTop: 2, fontWeight: '500' },
});

// ─── Segment card ─────────────────────────────────────────────────────────────
const SegmentCard = ({ seg, index }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 350, delay: index * 60, useNativeDriver: true }).start();
  }, []);
  return (
    <Animated.View style={{ opacity: fadeAnim }}>
      <View style={segSt.card}>
        <View style={segSt.indexBubble}>
          <Text style={segSt.indexTxt}>{index + 1}</Text>
        </View>
        <View style={segSt.info}>
          <View style={segSt.routeLine}>
            <Text style={segSt.fromTxt} numberOfLines={1}>{seg.from_place}</Text>
            <Text style={segSt.arrowTxt}>→</Text>
            <Text style={segSt.toTxt} numberOfLines={1}>{seg.to_place}</Text>
          </View>
          <View style={segSt.metaRow}>
            <View style={segSt.metaChip}>
              <Text style={segSt.metaTxt}>📏 {seg.distance_km?.toFixed(1)} km</Text>
            </View>
            <View style={segSt.metaChip}>
              <Text style={segSt.metaTxt}>⏱ {Math.round(seg.duration_minutes)} min</Text>
            </View>
            {seg.traffic_signals > 0 && (
              <View style={[segSt.metaChip, segSt.signalChip]}>
                <Text style={segSt.signalTxt}>🚦 {seg.traffic_signals}</Text>
              </View>
            )}
          </View>
        </View>
      </View>
    </Animated.View>
  );
};

const segSt = StyleSheet.create({
  card:        { backgroundColor: '#fff', borderRadius: 16, padding: 14, marginBottom: 10, flexDirection: 'row', alignItems: 'flex-start', gap: 12, shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  indexBubble: { width: 32, height: 32, borderRadius: 10, backgroundColor: '#FFF3EF', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: COLORS.primary, flexShrink: 0 },
  indexTxt:    { fontSize: 13, fontWeight: '800', color: COLORS.primary },
  info:        { flex: 1 },
  routeLine:   { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8, flexWrap: 'wrap' },
  fromTxt:     { fontSize: 12, fontWeight: '700', color: '#1A1A2E', flex: 1, flexShrink: 1 },
  arrowTxt:    { fontSize: 14, color: COLORS.primary, fontWeight: '900' },
  toTxt:       { fontSize: 12, fontWeight: '700', color: '#1A1A2E', flex: 1, flexShrink: 1 },
  metaRow:     { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  metaChip:    { backgroundColor: '#F6F7FB', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: '#E8E8F0' },
  metaTxt:     { fontSize: 12, color: '#1A1A2E', fontWeight: '500' },
  signalChip:  { backgroundColor: '#FFF8E1', borderColor: '#FFE082' },
  signalTxt:   { fontSize: 12, color: '#F57F17', fontWeight: '600' },
});

// ─── Stop list item ───────────────────────────────────────────────────────────
const StopItem = ({ place, index, total }) => {
  const isStart = index === 0;
  const isEnd   = index === total - 1;
  const color   = markerColor(index, total);
  return (
    <View style={stopSt.wrap}>
      {/* Vertical connector */}
      <View style={stopSt.connectorCol}>
        {index > 0 && <View style={stopSt.lineAbove} />}
        <View style={[stopSt.dot, { backgroundColor: color }]}>
          <Text style={stopSt.dotTxt}>{markerLabel(index, total)}</Text>
        </View>
        {index < total - 1 && <View style={stopSt.lineBelow} />}
      </View>
      {/* Content */}
      <View style={stopSt.content}>
        <Text style={stopSt.stopName} numberOfLines={1}>{place.name}</Text>
        <View style={stopSt.metaRow}>
          <Text style={[stopSt.badge, { backgroundColor: color + '22', color }]}>
            {isStart ? '🚀 Start' : isEnd ? '🏁 End' : `Stop ${index}`}
          </Text>
          {place.visit_duration_minutes > 0 && (
            <Text style={stopSt.duration}>⏳ {place.visit_duration_minutes} min visit</Text>
          )}
        </View>
      </View>
    </View>
  );
};

const stopSt = StyleSheet.create({
  wrap:         { flexDirection: 'row', gap: 14, paddingVertical: 4 },
  connectorCol: { alignItems: 'center', width: 30 },
  lineAbove:    { width: 2, flex: 0, height: 10, backgroundColor: '#E8E8F0', marginBottom: 2 },
  lineBelow:    { width: 2, flex: 1, minHeight: 10, backgroundColor: '#E8E8F0', marginTop: 2 },
  dot:          { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: '#fff', shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 4, elevation: 3 },
  dotTxt:       { fontSize: 11, fontWeight: '900', color: '#fff' },
  content:      { flex: 1, paddingBottom: 8 },
  stopName:     { fontSize: 14, fontWeight: '800', color: '#1A1A2E', marginBottom: 4 },
  metaRow:      { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge:        { fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  duration:     { fontSize: 11, color: '#7A7A9D', fontWeight: '500' },
});

// ─── Main Screen ──────────────────────────────────────────────────────────────
const RoutesScreen = ({ route, navigation }) => {
  const { selectedPlaces = [], userId, cityName } = route.params || {};

  const mapRef = useRef(null);
  const [mode,      setMode]      = useState('driving');
  const [loading,   setLoading]   = useState(true);
  const [routeData, setRouteData] = useState(null);
  const [waypoints, setWaypoints] = useState([]);
  const [tab,       setTab]       = useState('map');
  const [error,     setError]     = useState(null);

  // ── Fetch Route ───────────────────────────────────────────────────────────
  const fetchRoute = useCallback(async (transport = mode) => {
    if (!selectedPlaces || selectedPlaces.length < 2) {
      Alert.alert('Not enough places', 'Select at least 2 places to plan a route.');
      navigation.goBack();
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${BASE_URL}/routes`, {
        method: 'POST',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          waypoints: selectedPlaces.map((p, i) => ({
            place_id:               p.place_id,
            latitude:               p.latitude,
            longitude:              p.longitude,
            name:                   p.name,
            order:                  i + 1,
            visit_duration_minutes: p.visit_duration_minutes ?? 60,
            popularity_score:       Math.round(p.popularity_score ?? 50),
          })),
          optimize:       true,
          transport_mode: transport,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const msg = data.detail?.[0]?.msg || 'Could not calculate route';
        throw new Error(msg);
      }

      setRouteData(data);

      if (data.optimized_waypoints?.length > 0) {
        const enriched = data.optimized_waypoints.map(wp =>
          selectedPlaces.find(p => p.place_id === wp.place_id) ?? wp
        );
        setWaypoints(enriched);

        setTimeout(() => {
          mapRef.current?.fitToCoordinates(
            enriched.map(p => ({ latitude: p.latitude, longitude: p.longitude })),
            { edgePadding: { top: 80, right: 40, bottom: 80, left: 40 }, animated: true },
          );
        }, 400);
      } else {
        setWaypoints(selectedPlaces);
      }
    } catch (err) {
      const msg = err.message || 'Could not calculate route. Please try again.';
      setError(msg);
      Alert.alert('Route Error', msg, [
        { text: 'Go Back', onPress: () => navigation.goBack() },
        { text: 'Retry',   onPress: () => fetchRoute(transport) },
      ]);
    } finally {
      setLoading(false);
    }
  }, [selectedPlaces, userId]);

  useEffect(() => { fetchRoute('driving'); }, []);

  const handleModeChange = (m) => {
    setMode(m);
    fetchRoute(m);
  };

  // ── Polyline coords ────────────────────────────────────────────────────────
  const polylineCoords = routeData?.segments
    ? routeData.segments.flatMap(seg =>
        (seg.geometry || []).map(([lat, lon]) => ({ latitude: lat, longitude: lon }))
      )
    : waypoints.map(p => ({ latitude: p.latitude, longitude: p.longitude }));

  const initialRegion = selectedPlaces.length > 0
    ? {
        latitude:       selectedPlaces[0].latitude,
        longitude:      selectedPlaces[0].longitude,
        latitudeDelta:  0.20,
        longitudeDelta: 0.12,
      }
    : { latitude: 19.0760, longitude: 72.8777, latitudeDelta: 0.20, longitudeDelta: 0.12 };

  // ── Total visit time ───────────────────────────────────────────────────────
  const totalVisitMin = waypoints.reduce((a, p) => a + (p.visit_duration_minutes ?? 60), 0);

  return (
    <View style={s.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#F6F7FB" />

      {/* ── Map ─────────────────────────────────────────────────────────── */}
      <View style={s.mapWrap}>
        <MapView ref={mapRef} style={s.map} initialRegion={initialRegion}>
          {polylineCoords.length > 1 && (
            <Polyline
              coordinates={polylineCoords}
              strokeColor={routeData ? COLORS.primary : '#C0C0D0'}
              strokeWidth={routeData ? 4 : 2}
              lineDashPattern={routeData ? null : [8, 6]}
            />
          )}
          {waypoints.map((place, i) => (
            <Marker
              key={`${place.place_id}-${i}`}
              coordinate={{ latitude: place.latitude, longitude: place.longitude }}
              anchor={{ x: 0.5, y: 1 }}
            >
              <StopMarker index={i} total={waypoints.length} />
              <Callout>
                <View style={s.callout}>
                  <Text style={s.calloutName}>{place.name}</Text>
                  <Text style={s.calloutMeta}>
                    {i === 0 ? '🚀 Start' : i === waypoints.length - 1 ? '🏁 End' : `Stop ${i}`}
                    {place.visit_duration_minutes ? `  ·  ${place.visit_duration_minutes} min` : ''}
                  </Text>
                </View>
              </Callout>
            </Marker>
          ))}
        </MapView>

        {loading && (
          <View style={s.mapOverlay}>
            <View style={s.mapOverlayCard}>
              <ActivityIndicator color={COLORS.primary} size="small" />
              <Text style={s.mapOverlayTxt}>Optimising route…</Text>
            </View>
          </View>
        )}
      </View>

      {/* ── Bottom sheet ─────────────────────────────────────────────────── */}
      <ScrollView
        style={s.sheet}
        contentContainerStyle={s.sheetContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Handle + back */}
        <View style={s.handleRow}>
          <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.7}>
            <Text style={s.backArrow}>←</Text>
          </TouchableOpacity>
          <View style={s.handle} />
          <View style={{ width: 40 }} />
        </View>

        {/* Header */}
        <View style={s.header}>
          <Text style={s.title}>Your Route</Text>
          <Text style={s.subtitle}>📍 {cityName || 'Trip'}  ·  {selectedPlaces.length} stops</Text>
        </View>

        {/* Transport mode selector */}
        <View style={s.modeRow}>
          {TRANSPORT_MODES.map(m => (
            <TouchableOpacity
              key={m.key}
              style={[s.modeBtn, mode === m.key && s.modeBtnActive]}
              onPress={() => handleModeChange(m.key)}
              activeOpacity={0.75}
              disabled={loading}
            >
              <Text style={s.modeEmoji}>{m.emoji}</Text>
              <Text style={[s.modeTxt, mode === m.key && s.modeTxtActive]}>{m.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Stats row */}
        {routeData && !loading && (
          <View style={s.statsRow}>
            <StatPill
              icon="📏"
              value={routeData.total_distance_km?.toFixed(1) ?? '—'}
              label="km total"
              color="#4A5AE8"
            />
            <StatPill
              icon="⏱"
              value={`${Math.round(routeData.total_duration_minutes ?? 0)}`}
              label="min travel"
              color={COLORS.primary}
            />
            <StatPill
              icon="🧭"
              value={`${totalVisitMin}`}
              label="min visits"
              color="#22C55E"
            />
          </View>
        )}

        {/* Tab bar */}
        <View style={s.tabBar}>
          {[
            { key: 'map',      label: 'Overview' },
            { key: 'stops',    label: 'Stops' },
            { key: 'segments', label: 'Segments' },
          ].map(t => (
            <TouchableOpacity
              key={t.key}
              style={[s.tab, tab === t.key && s.tabActive]}
              onPress={() => setTab(t.key)}
              activeOpacity={0.75}
            >
              <Text style={[s.tabTxt, tab === t.key && s.tabTxtActive]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Tab: Overview ── */}
        {tab === 'map' && (
          <View style={s.card}>
            <Text style={s.cardTitle}>Route Overview</Text>
            {loading ? (
              <View style={s.waitRow}>
                <ActivityIndicator color={COLORS.primary} size="small" />
                <Text style={s.waitTxt}> Calculating optimised route…</Text>
              </View>
            ) : error ? (
              <View>
                <Text style={s.errTxt}>⚠️ {error}</Text>
                <TouchableOpacity style={s.retryBtn} onPress={() => fetchRoute(mode)}>
                  <Text style={s.retryBtnTxt}>Retry</Text>
                </TouchableOpacity>
              </View>
            ) : routeData ? (
              <>
                {[
                  { icon: '🗺️', text: `Optimised route for ${waypoints.length} stops via ${mode}` },
                  { icon: '✅', text: 'Stops reordered to minimise total travel time' },
                  routeData.total_traffic_signals > 0 && { icon: '🚦', text: `${routeData.total_traffic_signals} traffic signals along the route` },
                  { icon: '⏱', text: `Total journey: ${Math.round(routeData.total_duration_minutes + totalVisitMin)} min (travel + visits)` },
                ].filter(Boolean).map((row, i) => (
                  <View key={i} style={s.overviewRow}>
                    <Text style={s.overviewIcon}>{row.icon}</Text>
                    <Text style={s.overviewTxt}>{row.text}</Text>
                  </View>
                ))}
                {routeData.map_url && (
                  <TouchableOpacity style={s.openMapsBtn} onPress={() => Linking.openURL(routeData.map_url)} activeOpacity={0.8}>
                    <Text style={s.openMapsBtnTxt}>↗  Open in Maps App</Text>
                  </TouchableOpacity>
                )}
              </>
            ) : null}
          </View>
        )}

        {/* ── Tab: Stops ── */}
        {tab === 'stops' && (
          <View style={s.card}>
            <Text style={s.cardTitle}>
              Stop Order{routeData ? ' (Optimised)' : ''}
            </Text>
            {waypoints.length > 0 ? (
              waypoints.map((place, i) => (
                <StopItem key={`${place.place_id}-${i}`} place={place} index={i} total={waypoints.length} />
              ))
            ) : (
              <Text style={s.waitTxt}>Loading stops…</Text>
            )}
          </View>
        )}

        {/* ── Tab: Segments ── */}
        {tab === 'segments' && (
          <View>
            <Text style={[s.cardTitle, { marginBottom: 10 }]}>Leg-by-leg Breakdown</Text>
            {loading ? (
              <View style={s.waitRow}>
                <ActivityIndicator color={COLORS.primary} size="small" />
                <Text style={s.waitTxt}> Calculating segments…</Text>
              </View>
            ) : routeData?.segments?.length > 0 ? (
              routeData.segments.map((seg, i) => <SegmentCard key={i} seg={seg} index={i} />)
            ) : (
              <Text style={s.waitTxt}>No segment data available.</Text>
            )}
          </View>
        )}

        {/* Recalculate button */}
        <TouchableOpacity
          style={[s.recalcBtn, loading && s.recalcBtnDisabled]}
          onPress={() => fetchRoute(mode)}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading
            ? <ActivityIndicator size="small" color={COLORS.primary} />
            : <Text style={s.recalcBtnTxt}>↺  Recalculate Route</Text>
          }
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F6F7FB' },

  mapWrap:        { height: 300, position: 'relative' },
  map:            { ...StyleSheet.absoluteFillObject },
  mapOverlay:     { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.15)' },
  mapOverlayCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 18, paddingVertical: 12, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 10, elevation: 6 },
  mapOverlayTxt:  { fontSize: 14, fontWeight: '700', color: '#1A1A2E' },

  callout:     { padding: 8, minWidth: 160 },
  calloutName: { fontSize: 14, fontWeight: '800', color: '#1A1A2E' },
  calloutMeta: { fontSize: 12, color: '#7A7A9D', marginTop: 2 },

  sheet:        { flex: 1, backgroundColor: '#F6F7FB' },
  sheetContent: { padding: 16, paddingBottom: 48 },

  handleRow:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  handle:     { width: 40, height: 4, borderRadius: 2, backgroundColor: '#D7D7D7' },
  backBtn:    { width: 40, height: 40, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, elevation: 2 },
  backArrow:  { fontSize: 20, color: '#1A1A2E', fontWeight: '600' },

  header:   { marginBottom: 16 },
  title:    { fontSize: 28, fontWeight: '900', color: '#1A1A2E', letterSpacing: -0.5 },
  subtitle: { fontSize: 13, color: '#7A7A9D', marginTop: 4, fontWeight: '500' },

  modeRow:       { flexDirection: 'row', gap: 8, marginBottom: 16 },
  modeBtn:       { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 11, borderRadius: 12, borderWidth: 1.5, borderColor: '#E8E8F0', backgroundColor: '#fff' },
  modeBtnActive: { backgroundColor: '#FFF3EF', borderColor: COLORS.primary },
  modeEmoji:     { fontSize: 16 },
  modeTxt:       { fontSize: 12, color: '#7A7A9D', fontWeight: '600' },
  modeTxtActive: { color: COLORS.primary, fontWeight: '800' },

  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },

  tabBar:       { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 14, padding: 4, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, elevation: 1 },
  tab:          { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  tabActive:    { backgroundColor: COLORS.primary },
  tabTxt:       { fontSize: 13, color: '#7A7A9D', fontWeight: '600' },
  tabTxtActive: { color: '#fff', fontWeight: '800' },

  card:        { backgroundColor: '#fff', borderRadius: 20, padding: 16, shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.07, shadowRadius: 16, elevation: 3, marginBottom: 16 },
  cardTitle:   { fontSize: 13, fontWeight: '800', color: '#1A1A2E', marginBottom: 14, textTransform: 'uppercase', letterSpacing: 0.5 },

  overviewRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 12 },
  overviewIcon:{ fontSize: 16, width: 22 },
  overviewTxt: { flex: 1, fontSize: 13, color: '#555', lineHeight: 20, fontWeight: '500' },

  openMapsBtn:    { backgroundColor: '#FFF3EF', borderRadius: 10, paddingVertical: 11, alignItems: 'center', marginTop: 6, borderWidth: 1.5, borderColor: '#FFD5C8' },
  openMapsBtnTxt: { fontSize: 13, fontWeight: '800', color: COLORS.primary },

  waitRow:  { flexDirection: 'row', alignItems: 'center', paddingVertical: 16 },
  waitTxt:  { fontSize: 13, color: '#7A7A9D' },
  errTxt:   { fontSize: 13, color: '#E53935', marginBottom: 10 },
  retryBtn: { backgroundColor: COLORS.primary, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  retryBtnTxt: { fontSize: 13, fontWeight: '700', color: '#fff' },

  recalcBtn:         { marginTop: 4, backgroundColor: '#fff', borderRadius: 14, paddingVertical: 14, alignItems: 'center', borderWidth: 1.5, borderColor: '#E8E8F0' },
  recalcBtnDisabled: { opacity: 0.5 },
  recalcBtnTxt:      { fontSize: 14, fontWeight: '700', color: '#7A7A9D' },
});

export default RoutesScreen;