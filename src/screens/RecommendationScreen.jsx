import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, FlatList, ActivityIndicator,
  Alert, StatusBar, TouchableOpacity, Platform, Animated,
  ScrollView,
} from 'react-native';
import { COLORS } from '../utils/colors';

const BASE_URL = Platform.OS === 'android'
  ? 'http://10.0.2.2:8000'
  : 'http://127.0.0.1:8000';

// ─── Category emoji map ───────────────────────────────────────────────────────
const CAT_EMOJI = {
  historical: '🏛️', nature: '🌿', adventure: '🧗', religious: '🛕',
  beach: '🏖️', museum: '🏺', food: '🍽️', cultural: '🎭',
  shopping: '🛍️', wellness: '🧘', nightlife: '🌙', entertainment: '🎡',
};
const getCatEmoji = (cat) => CAT_EMOJI[cat?.toLowerCase()] ?? '📍';

// ─── Rating stars ─────────────────────────────────────────────────────────────
const RatingStars = ({ rating }) => {
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  return (
    <Text style={rs.stars}>
      {'★'.repeat(full)}{half ? '½' : ''}{'☆'.repeat(5 - full - (half ? 1 : 0))}
    </Text>
  );
};

// ─── Popularity bar ───────────────────────────────────────────────────────────
const PopularityBar = ({ score }) => {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: score / 100, duration: 700, useNativeDriver: false }).start();
  }, [score]);
  return (
    <View style={rs.popBarBg}>
      <Animated.View style={[rs.popBarFill, { width: anim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
    </View>
  );
};

// ─── Tag chip ────────────────────────────────────────────────────────────────
const TagChip = ({ tag }) => (
  <View style={rs.tagChip}>
    <Text style={rs.tagTxt}>#{tag}</Text>
  </View>
);

// ─── Place Card ───────────────────────────────────────────────────────────────
const PlaceCard = ({ item, index, selected, onSelect, onPreview }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const place = item.place;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, delay: index * 80, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 400, delay: index * 80, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View style={[rs.cardWrap, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      <TouchableOpacity
        style={[rs.card, selected && rs.cardSelected]}
        onPress={() => onSelect(place)}
        activeOpacity={0.85}
      >
        {/* Selection badge */}
        <View style={[rs.selBadge, selected && rs.selBadgeActive]}>
          <Text style={[rs.selBadgeTxt, selected && rs.selBadgeTxtActive]}>
            {selected ? '✓' : String(index + 1)}
          </Text>
        </View>

        {/* Category + city row */}
        <View style={rs.cardTopRow}>
          <View style={rs.catBadge}>
            <Text style={rs.catEmoji}>{getCatEmoji(place.category)}</Text>
            <Text style={rs.catTxt}>{place.category}</Text>
          </View>
          <View style={rs.cityBadge}>
            <Text style={rs.cityTxt}>📍 {place.city}</Text>
          </View>
        </View>

        {/* Name */}
        <Text style={[rs.placeName, selected && rs.placeNameSel]} numberOfLines={2}>
          {place.name}
        </Text>

        {/* Description */}
        <Text style={rs.placeDesc} numberOfLines={3}>{place.description}</Text>

        {/* Tags */}
        {place.tags?.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={rs.tagsScroll}>
            {place.tags.slice(0, 5).map((tag, i) => <TagChip key={i} tag={tag} />)}
          </ScrollView>
        )}

        {/* Rating + popularity */}
        <View style={rs.metaRow}>
          <View style={rs.ratingWrap}>
            <RatingStars rating={place.avg_rating} />
            <Text style={rs.ratingNum}>{place.avg_rating?.toFixed(1)}</Text>
          </View>
          <View style={rs.popWrap}>
            <Text style={rs.popLabel}>Popularity</Text>
            <PopularityBar score={place.popularity_score} />
            <Text style={rs.popNum}>{Math.round(place.popularity_score)}%</Text>
          </View>
        </View>

        {/* Preview button */}
        <TouchableOpacity style={rs.previewBtn} onPress={() => onPreview(place)} activeOpacity={0.8}>
          <Text style={rs.previewBtnTxt}>▶  Preview Videos</Text>
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
};

// ─── Header ───────────────────────────────────────────────────────────────────
const ScreenHeader = ({ cityName, cityEmoji, count, selected, onBack, onRoute }) => (
  <View style={rs.header}>
    <TouchableOpacity style={rs.backBtn} onPress={onBack} activeOpacity={0.7}>
      <Text style={rs.backArrow}>←</Text>
    </TouchableOpacity>
    <View style={rs.headerCenter}>
      <Text style={rs.headerTitle}>
        {cityEmoji} {cityName}
      </Text>
      <Text style={rs.headerSub}>{count} places found</Text>
    </View>
    <TouchableOpacity
      style={[rs.routeBtn, selected < 2 && rs.routeBtnDisabled]}
      onPress={onRoute}
      activeOpacity={0.8}
      disabled={selected < 2}
    >
      <Text style={[rs.routeBtnTxt, selected < 2 && rs.routeBtnTxtDisabled]}>
        Route{selected > 0 ? ` (${selected})` : ''}
      </Text>
    </TouchableOpacity>
  </View>
);

// ─── Filter bar ───────────────────────────────────────────────────────────────
const FilterBar = ({ categories, activeFilter, onFilter }) => {
  const all = ['all', ...categories];
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={rs.filterScroll}
      style={rs.filterBar}
    >
      {all.map(cat => (
        <TouchableOpacity
          key={cat}
          style={[rs.filterChip, activeFilter === cat && rs.filterChipActive]}
          onPress={() => onFilter(cat)}
          activeOpacity={0.75}
        >
          {cat !== 'all' && <Text style={rs.filterEmoji}>{getCatEmoji(cat)}</Text>}
          <Text style={[rs.filterTxt, activeFilter === cat && rs.filterTxtActive]}>
            {cat === 'all' ? '✦ All' : cat}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
};

// ─── Selection Footer ─────────────────────────────────────────────────────────
const SelectionFooter = ({ selectedPlaces, onClear, onRoute }) => {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(anim, {
      toValue: selectedPlaces.length >= 2 ? 1 : 0,
      useNativeDriver: true,
      tension: 80,
      friction: 10,
    }).start();
  }, [selectedPlaces.length]);

  return (
    <Animated.View style={[rs.footer, {
      transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [100, 0] }) }],
      opacity: anim,
    }]}>
      <View style={rs.footerLeft}>
        <Text style={rs.footerCount}>{selectedPlaces.length}</Text>
        <Text style={rs.footerLabel}>places selected</Text>
      </View>
      <View style={rs.footerNames}>
        {selectedPlaces.slice(0, 2).map((p, i) => (
          <Text key={i} style={rs.footerName} numberOfLines={1}>
            {getCatEmoji(p.category)} {p.name}
          </Text>
        ))}
        {selectedPlaces.length > 2 && (
          <Text style={rs.footerMore}>+{selectedPlaces.length - 2} more</Text>
        )}
      </View>
      <View style={rs.footerActions}>
        <TouchableOpacity style={rs.clearBtn} onPress={onClear} activeOpacity={0.7}>
          <Text style={rs.clearBtnTxt}>✕</Text>
        </TouchableOpacity>
        <TouchableOpacity style={rs.goRouteBtn} onPress={onRoute} activeOpacity={0.8}>
          <Text style={rs.goRouteBtnTxt}>Plan Route →</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

// ─── Main Screen ──────────────────────────────────────────────────────────────
const RecommendationScreen = ({ route, navigation }) => {
  const { payload, cityName = 'City', cityEmoji = '📍', companion } = route.params || {};

  const [loading, setLoading]           = useState(true);
  const [recommendations, setRecs]      = useState([]);
  const [selectedPlaces, setSelected]   = useState([]);
  const [activeFilter, setFilter]       = useState('all');
  const [error, setError]               = useState(null);

  // Derived list of unique categories from results
  const categories = [...new Set(recommendations.map(r => r.place.category).filter(Boolean))];

  // Filtered view
  const filtered = activeFilter === 'all'
    ? recommendations
    : recommendations.filter(r => r.place.category === activeFilter);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`${BASE_URL}/recommendations`, {
        method: 'POST',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (response.ok) {
        setRecs(data.recommendations || []);
      } else {
        const msg = data.detail?.[0]?.msg || 'Something went wrong';
        setError(msg);
        Alert.alert('Error', msg);
      }
    } catch (err) {
      const msg = 'Network error — make sure the server is running.';
      setError(msg);
      Alert.alert('Network Error', msg);
    } finally {
      setLoading(false);
    }
  };

  const toggleSelect = (place) => {
    setSelected(prev => {
      const exists = prev.find(p => p.place_id === place.place_id);
      if (exists) return prev.filter(p => p.place_id !== place.place_id);
      return [...prev, place];
    });
  };

  const isSelected = (place) => !!selectedPlaces.find(p => p.place_id === place.place_id);

  const handlePreview = (place) => {
    navigation.navigate('VideoPreview', { place });
  };

  const handleRoute = () => {
    if (selectedPlaces.length < 2) {
      Alert.alert('Select Places', 'Please select at least 2 places to plan a route.');
      return;
    }
    navigation.navigate('Routes', {
      selectedPlaces: selectedPlaces.map((p, i) => ({
        ...p,
        order: i + 1,
        visit_duration_minutes: 60,
        popularity_score: p.popularity_score ?? 50,
      })),
      userId: payload?.user_id,
      cityName,
    });
  };

  const renderItem = ({ item, index }) => (
    <PlaceCard
      item={item}
      index={index}
      selected={isSelected(item.place)}
      onSelect={toggleSelect}
      onPreview={handlePreview}
    />
  );

  return (
    <View style={rs.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      <ScreenHeader
        cityName={cityName}
        cityEmoji={cityEmoji}
        count={recommendations.length}
        selected={selectedPlaces.length}
        onBack={() => navigation.goBack()}
        onRoute={handleRoute}
      />

      {categories.length > 0 && (
        <FilterBar categories={categories} activeFilter={activeFilter} onFilter={setFilter} />
      )}

      {loading ? (
        <View style={rs.loadingWrap}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={rs.loadingTxt}>Finding the best places for you…</Text>
        </View>
      ) : error ? (
        <View style={rs.errorWrap}>
          <Text style={rs.errorEmoji}>⚠️</Text>
          <Text style={rs.errorTxt}>{error}</Text>
          <TouchableOpacity style={rs.retryBtn} onPress={fetchData}>
            <Text style={rs.retryBtnTxt}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.place.place_id.toString()}
          renderItem={renderItem}
          contentContainerStyle={rs.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={rs.emptyWrap}>
              <Text style={rs.emptyEmoji}>🔍</Text>
              <Text style={rs.emptyTxt}>No places found for this filter.</Text>
            </View>
          }
          ListFooterComponent={<View style={{ height: selectedPlaces.length >= 2 ? 140 : 32 }} />}
        />
      )}

      <SelectionFooter
        selectedPlaces={selectedPlaces}
        onClear={() => setSelected([])}
        onRoute={handleRoute}
      />
    </View>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────
const rs = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F6F7FB' },

  // Header
  header:        { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 12, paddingTop: Platform.OS === 'ios' ? 52 : 20, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  backBtn:       { width: 40, height: 40, borderRadius: 12, backgroundColor: '#F6F7FB', alignItems: 'center', justifyContent: 'center' },
  backArrow:     { fontSize: 20, color: '#1A1A2E', fontWeight: '600' },
  headerCenter:  { flex: 1, marginHorizontal: 12 },
  headerTitle:   { fontSize: 18, fontWeight: '800', color: '#1A1A2E' },
  headerSub:     { fontSize: 12, color: '#7A7A9D', marginTop: 1 },
  routeBtn:      { backgroundColor: COLORS.primary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  routeBtnDisabled: { backgroundColor: '#E8E8F0' },
  routeBtnTxt:   { fontSize: 13, fontWeight: '700', color: '#fff' },
  routeBtnTxtDisabled: { color: '#ABABC0' },

  // Filter bar
  filterBar:    { backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F0F0F0', maxHeight: 52 },
  filterScroll: { paddingHorizontal: 16, paddingVertical: 10, gap: 8, flexDirection: 'row' },
  filterChip:   { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 14, paddingVertical: 5, borderRadius: 20, borderWidth: 1.5, borderColor: '#E8E8F0', backgroundColor: '#F6F7FB' },
  filterChipActive: { backgroundColor: '#FFF3EF', borderColor: COLORS.primary },
  filterEmoji:  { fontSize: 13 },
  filterTxt:    { fontSize: 12, fontWeight: '600', color: '#7A7A9D' },
  filterTxtActive: { color: COLORS.primary },

  // List
  listContent: { padding: 16, paddingTop: 12 },

  // Card
  cardWrap:     { marginBottom: 14 },
  card:         { backgroundColor: '#fff', borderRadius: 20, padding: 16, borderWidth: 1.5, borderColor: '#F0F0F0', shadowColor: '#6B6BFF', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 3 },
  cardSelected: { borderColor: COLORS.primary, backgroundColor: '#FFFBFA', shadowOpacity: 0.14 },

  // Selection badge
  selBadge:        { position: 'absolute', top: 12, right: 12, width: 28, height: 28, borderRadius: 14, backgroundColor: '#F0F0F0', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#E0E0E0' },
  selBadgeActive:  { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  selBadgeTxt:     { fontSize: 11, fontWeight: '800', color: '#888' },
  selBadgeTxtActive: { color: '#fff' },

  // Card top row
  cardTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, marginRight: 36 },
  catBadge:   { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#FFF3EF', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  catEmoji:   { fontSize: 13 },
  catTxt:     { fontSize: 11, fontWeight: '700', color: COLORS.primary, textTransform: 'capitalize' },
  cityBadge:  { backgroundColor: '#F0F4FF', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  cityTxt:    { fontSize: 11, fontWeight: '600', color: '#4A5AE8' },

  // Name & desc
  placeName:    { fontSize: 18, fontWeight: '800', color: '#1A1A2E', marginBottom: 6, lineHeight: 24 },
  placeNameSel: { color: COLORS.primary },
  placeDesc:    { fontSize: 13, color: '#666', lineHeight: 19, marginBottom: 10 },

  // Tags
  tagsScroll: { marginBottom: 10 },
  tagChip:    { backgroundColor: '#F6F7FB', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, marginRight: 6, borderWidth: 1, borderColor: '#E8E8F0' },
  tagTxt:     { fontSize: 11, color: '#7A7A9D', fontWeight: '500' },

  // Meta row
  metaRow:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  ratingWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stars:      { fontSize: 13, color: '#F5A623', letterSpacing: 1 },
  ratingNum:  { fontSize: 14, fontWeight: '700', color: '#1A1A2E' },
  popWrap:    { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, marginLeft: 16 },
  popLabel:   { fontSize: 11, color: '#7A7A9D', fontWeight: '500' },
  popBarBg:   { flex: 1, height: 5, backgroundColor: '#F0F0F0', borderRadius: 3, overflow: 'hidden' },
  popBarFill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: 3 },
  popNum:     { fontSize: 11, fontWeight: '700', color: COLORS.primary },

  // Preview button
  previewBtn:    { backgroundColor: '#FFF3EF', borderRadius: 10, paddingVertical: 10, alignItems: 'center', borderWidth: 1.5, borderColor: '#FFD5C8' },
  previewBtnTxt: { fontSize: 13, fontWeight: '700', color: COLORS.primary },

  // Loading / error / empty
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  loadingTxt:  { fontSize: 14, color: '#7A7A9D', fontWeight: '500' },
  errorWrap:   { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
  errorEmoji:  { fontSize: 40 },
  errorTxt:    { fontSize: 14, color: '#666', textAlign: 'center', lineHeight: 20 },
  retryBtn:    { backgroundColor: COLORS.primary, paddingHorizontal: 24, paddingVertical: 10, borderRadius: 10 },
  retryBtnTxt: { color: '#fff', fontWeight: '700', fontSize: 14 },
  emptyWrap:   { alignItems: 'center', padding: 40, gap: 12 },
  emptyEmoji:  { fontSize: 40 },
  emptyTxt:    { fontSize: 14, color: '#7A7A9D', textAlign: 'center' },

  // Footer
  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#fff',
    borderTopWidth: 1, borderTopColor: '#F0F0F0',
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 16, paddingBottom: Platform.OS === 'ios' ? 32 : 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 12,
    flexDirection: 'row', alignItems: 'center', gap: 10,
  },
  footerLeft:    { alignItems: 'center', minWidth: 36 },
  footerCount:   { fontSize: 24, fontWeight: '900', color: COLORS.primary, lineHeight: 28 },
  footerLabel:   { fontSize: 9, color: '#7A7A9D', fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  footerNames:   { flex: 1 },
  footerName:    { fontSize: 12, fontWeight: '600', color: '#1A1A2E', marginBottom: 1 },
  footerMore:    { fontSize: 11, color: '#7A7A9D' },
  footerActions: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  clearBtn:      { width: 36, height: 36, borderRadius: 10, backgroundColor: '#F6F7FB', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E8E8F0' },
  clearBtnTxt:   { fontSize: 14, color: '#888', fontWeight: '700' },
  goRouteBtn:    { backgroundColor: COLORS.primary, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12 },
  goRouteBtnTxt: { fontSize: 13, fontWeight: '800', color: '#fff' },
});

export default RecommendationScreen;