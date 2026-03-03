import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, Image, Dimensions, Modal } from 'react-native';

const { width } = Dimensions.get('window');

const CATEGORIES = [
  { id: 'all', label: 'All', emoji: '📚' },
  { id: 'menstrual', label: 'Menstrual', emoji: '🩸' },
  { id: 'nutrition', label: 'Nutrition', emoji: '🥗' },
  { id: 'fitness', label: 'Fitness', emoji: '🏃‍♀️' },
  { id: 'sexual', label: 'Sexual Health', emoji: '❤️' },
  { id: 'mental', label: 'Mental Health', emoji: '🧠' },
  { id: 'conditions', label: 'Conditions', emoji: '🏥' },
  { id: 'hygiene', label: 'Hygiene', emoji: '🧴' },
];

const ARTICLES = [
  // Menstrual Health
  {
    id: 1, category: 'menstrual',
    title: 'Understanding Your Menstrual Cycle Phases',
    summary: 'Your cycle has 4 distinct phases, each with unique hormonal patterns that affect your body and mood.',
    content: 'The menstrual cycle consists of four phases:\n\n1. **Menstrual Phase (Days 1-5):** Your period. The uterine lining sheds. Estrogen and progesterone are low.\n\n2. **Follicular Phase (Days 1-14):** Overlaps with menstruation. FSH stimulates follicle growth in the ovaries. Estrogen rises, thickening the uterine lining.\n\n3. **Ovulation (Day 14):** A surge in LH triggers the release of a mature egg. This is your most fertile time.\n\n4. **Luteal Phase (Days 15-28):** The empty follicle becomes the corpus luteum, producing progesterone. If the egg isn\'t fertilized, hormone levels drop, triggering your next period.\n\nUnderstanding these phases helps you predict symptoms, optimize workouts, and plan nutrition.',
    image: 'https://images.unsplash.com/photo-1559757148-5c350d0d3c56?auto=format&fit=crop&q=80&w=400',
    readTime: '5 min',
  },
  {
    id: 2, category: 'menstrual',
    title: 'When Is Your Period Considered Irregular?',
    summary: 'Learn what constitutes an irregular period and when you should see a doctor.',
    content: 'A normal menstrual cycle ranges from 21-35 days. Your period is considered irregular if:\n\n- Cycles are shorter than 21 days or longer than 35 days\n- You miss 3 or more periods in a row\n- Flow is significantly heavier or lighter than usual\n- Bleeding lasts more than 7 days\n- Severe pain that interferes with daily activities\n\n**Common Causes:**\n- Stress and lifestyle changes\n- PCOS (Polycystic Ovary Syndrome)\n- Thyroid disorders\n- Extreme weight changes\n- Excessive exercise\n\n**When to See a Doctor:**\nIf your periods are consistently irregular, very painful, or absent for 3+ months, consult a gynecologist for evaluation.',
    image: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&q=80&w=400',
    readTime: '4 min',
  },
  {
    id: 3, category: 'menstrual',
    title: 'Managing Heavy Menstrual Flow',
    summary: 'Tips and medical advice for dealing with heavy periods (menorrhagia).',
    content: 'Heavy menstrual bleeding affects 1 in 5 women. You may have heavy flow if:\n\n- You soak through a pad/tampon every hour for several hours\n- You need to use double protection\n- You pass blood clots larger than a quarter\n- Bleeding lasts more than 7 days\n\n**Home Remedies:**\n- Iron-rich foods (spinach, red meat, beans)\n- Stay hydrated\n- Apply heat to abdomen for cramp relief\n- Anti-inflammatory foods (ginger, turmeric)\n\n**Medical Options:**\n- NSAIDs (ibuprofen) can reduce flow by 25-30%\n- Hormonal birth control\n- Tranexamic acid\n- Iron supplements\n\nAlways consult your doctor if heavy bleeding is new or worsening.',
    image: 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&q=80&w=400',
    readTime: '6 min',
  },
  // Nutrition
  {
    id: 4, category: 'nutrition',
    title: 'Best Foods for Each Cycle Phase',
    summary: 'Optimize your nutrition based on where you are in your menstrual cycle.',
    content: '**Menstrual Phase (Days 1-5):**\n- Iron-rich: spinach, lentils, red meat\n- Anti-inflammatory: salmon, walnuts, berries\n- Warm foods: soups, stews, herbal teas\n\n**Follicular Phase (Days 6-14):**\n- Light, vibrant foods: salads, fermented foods\n- Protein: eggs, lean chicken, tofu\n- Complex carbs: quinoa, sweet potato\n\n**Ovulation (Days 14-16):**\n- Raw fruits and vegetables\n- Fiber-rich foods\n- Zinc: pumpkin seeds, chickpeas\n\n**Luteal Phase (Days 17-28):**\n- Magnesium: dark chocolate, nuts, bananas\n- B vitamins: whole grains, avocado\n- Calcium: yogurt, almonds\n- Reduce salt and caffeine to minimize bloating',
    image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&q=80&w=400',
    readTime: '5 min',
  },
  {
    id: 5, category: 'nutrition',
    title: 'Iron: The Most Important Mineral for Women',
    summary: 'Why iron deficiency is so common in menstruating women and how to prevent it.',
    content: 'Women lose 1mg of iron for every day of their period. Heavy periods can cause significant iron loss.\n\n**Signs of Iron Deficiency:**\n- Extreme fatigue\n- Pale skin\n- Brittle nails\n- Hair loss\n- Dizziness\n- Cold hands and feet\n\n**Top Iron Sources:**\n- Heme iron (better absorbed): red meat, organ meats, shellfish\n- Non-heme iron: spinach, lentils, fortified cereals, tofu\n\n**Absorption Tips:**\n- Pair iron with vitamin C (lemon juice, bell peppers)\n- Avoid coffee/tea with iron-rich meals\n- Cook in cast iron pans\n\nRecommended daily intake for menstruating women: 18mg/day.',
    image: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&q=80&w=400',
    readTime: '4 min',
  },
  // Fitness
  {
    id: 6, category: 'fitness',
    title: 'Exercise Based on Your Cycle Phase',
    summary: 'Sync your workouts with your hormones for better results and recovery.',
    content: '**Menstrual Phase:** Light movement\n- Gentle yoga (child\'s pose, cat-cow)\n- Walking\n- Light stretching\n- Swimming\n\n**Follicular Phase:** Build intensity\n- HIIT workouts\n- Strength training\n- Running\n- Dance classes\n\n**Ovulation:** Peak performance\n- Your strongest time!\n- Heavy lifting\n- Sprint intervals\n- Competitive sports\n\n**Luteal Phase:** Moderate, then wind down\n- Early luteal: moderate cardio, Pilates\n- Late luteal: yoga, walking\n- Focus on flexibility and recovery\n\n**Key Principle:** Listen to your body. These are guidelines, not rules.',
    image: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&q=80&w=400',
    readTime: '5 min',
  },
  {
    id: 7, category: 'fitness',
    title: 'Yoga Poses for Period Cramp Relief',
    summary: '5 simple yoga poses that can significantly reduce menstrual pain.',
    content: '**1. Child\'s Pose (Balasana)**\nKneel, sit back on heels, fold forward. Hold 1-2 minutes. Relieves lower back and pelvic tension.\n\n**2. Cat-Cow Stretch**\nOn all fours, alternate arching and rounding your back. 10 cycles. Eases abdominal cramps.\n\n**3. Supine Twist**\nLie on back, pull one knee across body. Hold 30 seconds each side. Relieves bloating.\n\n**4. Reclined Butterfly (Supta Baddha Konasana)**\nLie back, soles of feet together, knees fall open. Hold 2-3 minutes. Opens hips and pelvis.\n\n**5. Legs Up the Wall**\nLie with legs straight up against a wall. Hold 5 minutes. Improves circulation and reduces fatigue.\n\n**Tips:**\n- Use props (pillows, blankets) for comfort\n- Breathe deeply through each pose\n- Never push through sharp pain',
    image: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&q=80&w=400',
    readTime: '4 min',
  },
  // Sexual Health
  {
    id: 8, category: 'sexual',
    title: 'Understanding Your Fertility Window',
    summary: 'When are you most fertile, and how to track it naturally.',
    content: 'Your fertility window is approximately 6 days each cycle: the 5 days before ovulation and ovulation day itself.\n\n**How to Track:**\n1. **Calendar Method:** Ovulation typically occurs 14 days before your next period\n2. **Basal Body Temperature:** Temperature rises 0.2°C after ovulation\n3. **Cervical Mucus:** Becomes clear and stretchy (egg-white consistency) near ovulation\n4. **Ovulation Tests:** OPK strips detect LH surge\n\n**Signs of Ovulation:**\n- Mild pelvic pain (mittelschmerz)\n- Increased libido\n- Light spotting\n- Breast tenderness\n- Heightened sense of smell\n\n**Important:** The fertility window prediction in this app is for informational purposes. It should NOT be used as the sole method of contraception.',
    image: 'https://images.unsplash.com/photo-1518152006812-edab29b069ac?auto=format&fit=crop&q=80&w=400',
    readTime: '5 min',
  },
  // Mental Health
  {
    id: 9, category: 'mental',
    title: 'PMS vs PMDD: Know the Difference',
    summary: 'When premenstrual symptoms cross the line from normal to clinical.',
    content: '**PMS (Premenstrual Syndrome):**\nAffects up to 75% of women. Symptoms are manageable.\n- Mood swings, irritability\n- Bloating, breast tenderness\n- Food cravings\n- Mild fatigue\n\n**PMDD (Premenstrual Dysphoric Disorder):**\nAffects 3-8% of women. Symptoms severely disrupt life.\n- Severe depression or hopelessness\n- Intense anxiety or panic attacks\n- Feeling out of control\n- Suicidal thoughts\n- Inability to function at work/school\n\n**Key Difference:** PMDD symptoms are severe enough to interfere with daily life and relationships.\n\n**When to Seek Help:**\nIf premenstrual symptoms regularly prevent you from functioning normally, talk to your doctor. PMDD is treatable with:\n- SSRIs (antidepressants)\n- Hormonal treatments\n- CBT therapy\n- Lifestyle modifications',
    image: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=400',
    readTime: '6 min',
  },
  {
    id: 10, category: 'mental',
    title: 'Stress and Your Menstrual Cycle',
    summary: 'How chronic stress disrupts your hormones and period regularity.',
    content: 'Chronic stress activates your hypothalamic-pituitary-adrenal (HPA) axis, releasing cortisol. High cortisol suppresses reproductive hormones.\n\n**Effects on Your Cycle:**\n- Delayed or missed periods\n- Shorter luteal phase\n- Heavier or lighter flow\n- More severe PMS\n- Increased cramps\n\n**Stress Management Tips:**\n- Deep breathing exercises (4-7-8 technique)\n- Regular physical activity\n- Adequate sleep (7-9 hours)\n- Limit caffeine and alcohol\n- Practice mindfulness or meditation\n- Connect with supportive people\n- Reduce screen time before bed\n\n**When Stress is the Cause:**\nIf you\'ve missed 3+ periods and major stress is present, see your doctor to rule out other causes and discuss stress management strategies.',
    image: 'https://images.unsplash.com/photo-1499209974431-9dddcece7f88?auto=format&fit=crop&q=80&w=400',
    readTime: '5 min',
  },
  // Conditions
  {
    id: 11, category: 'conditions',
    title: 'PCOS: Signs, Symptoms & What to Do',
    summary: 'Polycystic Ovary Syndrome affects 1 in 10 women. Learn the warning signs.',
    content: 'PCOS is a hormonal disorder causing enlarged ovaries with small cysts.\n\n**Common Signs:**\n- Irregular or missed periods\n- Excess hair growth (face, chest, back)\n- Acne and oily skin\n- Weight gain (especially around waist)\n- Hair thinning on scalp\n- Difficulty getting pregnant\n- Skin darkening (neck, underarms)\n\n**Diagnosis:**\nDoctor will check for at least 2 of 3 criteria:\n1. Irregular periods\n2. Excess androgens (blood test or physical signs)\n3. Polycystic ovaries (ultrasound)\n\n**Management:**\n- Healthy diet (anti-inflammatory, low GI)\n- Regular exercise (150 min/week)\n- Weight management (5% loss can help)\n- Medications (metformin, birth control, anti-androgens)\n- Stress reduction\n\n**Important:** PCOS is manageable with proper medical care. Early diagnosis is key.',
    image: 'https://images.unsplash.com/photo-1551076805-e1869033e561?auto=format&fit=crop&q=80&w=400',
    readTime: '7 min',
  },
  {
    id: 12, category: 'conditions',
    title: 'Endometriosis: Painful Periods Are NOT Normal',
    summary: 'If period pain prevents you from functioning, it could be endometriosis.',
    content: 'Endometriosis occurs when tissue similar to the uterine lining grows outside the uterus.\n\n**Symptoms:**\n- Severe menstrual cramps that worsen over time\n- Pain during or after sex\n- Pain with bowel movements or urination\n- Heavy periods\n- Infertility\n- Chronic pelvic pain\n- Fatigue\n\n**Key Facts:**\n- Affects ~10% of reproductive-age women\n- Average diagnosis delay: 7-10 years\n- NOT caused by anything you did\n\n**Diagnosis:**\n- Symptom history\n- Pelvic exam\n- Ultrasound or MRI\n- Definitive: laparoscopy (minor surgery)\n\n**Treatment Options:**\n- Pain management (NSAIDs)\n- Hormonal therapy\n- Surgery (laparoscopy)\n- Fertility treatments if needed\n\n**Advocacy:** If your pain is dismissed, seek a second opinion. Your pain is valid.',
    image: 'https://images.unsplash.com/photo-1559757175-0eb30cd8c063?auto=format&fit=crop&q=80&w=400',
    readTime: '6 min',
  },
  // Hygiene
  {
    id: 13, category: 'hygiene',
    title: 'Menstrual Products Compared: Pads, Tampons, Cups & More',
    summary: 'A comprehensive guide to choosing the right menstrual product for you.',
    content: '**Disposable Pads:**\n✅ Easy to use, widely available\n❌ Environmental impact, can cause rashes\nBest for: Beginners, overnight use\n\n**Tampons:**\n✅ Discreet, good for swimming\n❌ TSS risk (rare), environmental impact\nBest for: Active lifestyles, swimming\n\n**Menstrual Cups:**\n✅ Reusable (5-10 years), cost-effective, eco-friendly\n❌ Learning curve, requires cleaning\nBest for: Eco-conscious, heavy flow, long wear (12 hours)\n\n**Period Underwear:**\n✅ Comfortable, reusable\n❌ Upfront cost, needs washing\nBest for: Light days, backup protection\n\n**Menstrual Discs:**\n✅ Can be worn during sex, high capacity\n❌ Messy removal initially\nBest for: Active people, intimacy during period\n\n**Tips:**\n- Change pads/tampons every 4-6 hours\n- Sterilize cups between cycles\n- Always wash hands before and after',
    image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&q=80&w=400',
    readTime: '5 min',
  },
];

const ContentScreen = ({ navigation }: any) => {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedArticle, setSelectedArticle] = useState<any>(null);

  const filteredArticles = selectedCategory === 'all'
    ? ARTICLES
    : ARTICLES.filter(a => a.category === selectedCategory);

  if (selectedArticle) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setSelectedArticle(null)} style={styles.backBtn}>
            <Text style={styles.backTxt}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Article</Text>
          <View style={{ width: 60 }} />
        </View>
        <ScrollView contentContainerStyle={styles.articleDetail}>
          <Image source={{ uri: selectedArticle.image }} style={styles.articleDetailImg} />
          <Text style={styles.articleDetailTitle}>{selectedArticle.title}</Text>
          <View style={styles.articleMeta}>
            <Text style={styles.articleMetaText}>📖 {selectedArticle.readTime} read</Text>
            <Text style={styles.articleMetaText}>
              {CATEGORIES.find(c => c.id === selectedArticle.category)?.emoji} {CATEGORIES.find(c => c.id === selectedArticle.category)?.label}
            </Text>
          </View>
          <Text style={styles.articleDetailContent}>{selectedArticle.content}</Text>
          <View style={styles.articleDisclaimer}>
            <Text style={styles.disclaimerText}>⚕️ This article is for informational purposes only. Always consult a healthcare professional for medical advice.</Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backTxt}>✕</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Health Library</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Category tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryBar}>
        {CATEGORIES.map(cat => (
          <TouchableOpacity
            key={cat.id}
            style={[styles.categoryTab, selectedCategory === cat.id && styles.categoryTabActive]}
            onPress={() => setSelectedCategory(cat.id)}
          >
            <Text style={styles.categoryEmoji}>{cat.emoji}</Text>
            <Text style={[styles.categoryLabel, selectedCategory === cat.id && styles.categoryLabelActive]}>{cat.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Featured article (first) */}
        {filteredArticles.length > 0 && (
          <TouchableOpacity
            style={styles.featuredCard}
            onPress={() => setSelectedArticle(filteredArticles[0])}
          >
            <Image source={{ uri: filteredArticles[0].image }} style={styles.featuredImg} />
            <View style={styles.featuredOverlay}>
              <Text style={styles.featuredCategory}>
                {CATEGORIES.find(c => c.id === filteredArticles[0].category)?.emoji} {CATEGORIES.find(c => c.id === filteredArticles[0].category)?.label}
              </Text>
              <Text style={styles.featuredTitle}>{filteredArticles[0].title}</Text>
              <Text style={styles.featuredReadTime}>📖 {filteredArticles[0].readTime}</Text>
            </View>
          </TouchableOpacity>
        )}

        {/* Article grid */}
        <View style={styles.grid}>
          {filteredArticles.slice(1).map((article) => (
            <TouchableOpacity
              key={article.id}
              style={styles.gridCard}
              onPress={() => setSelectedArticle(article)}
            >
              <Image source={{ uri: article.image }} style={styles.gridImg} />
              <View style={styles.gridInfo}>
                <Text style={styles.gridTitle} numberOfLines={2}>{article.title}</Text>
                <Text style={styles.gridSummary} numberOfLines={2}>{article.summary}</Text>
                <Text style={styles.gridReadTime}>📖 {article.readTime}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.articlesCount}>
          <Text style={styles.articlesCountText}>{filteredArticles.length} articles in this category</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
  },
  backBtn: {
    padding: 10,
  },
  backTxt: {
    fontSize: 16,
    color: '#7B5EA7',
    fontWeight: '700',
  },
  categoryBar: {
    paddingHorizontal: 15,
    paddingVertical: 12,
    backgroundColor: '#FAFAFA',
  },
  categoryTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#EEE',
  },
  categoryTabActive: {
    backgroundColor: '#7B5EA7',
    borderColor: '#7B5EA7',
  },
  categoryEmoji: {
    fontSize: 14,
    marginRight: 5,
  },
  categoryLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#666',
  },
  categoryLabelActive: {
    color: '#FFF',
  },
  scrollContent: {
    paddingBottom: 40,
    paddingHorizontal: 20,
  },
  featuredCard: {
    marginTop: 20,
    borderRadius: 24,
    overflow: 'hidden',
    height: 220,
    marginBottom: 20,
  },
  featuredImg: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F3EDF9',
  },
  featuredOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  featuredCategory: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
    opacity: 0.85,
  },
  featuredTitle: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '900',
    lineHeight: 24,
  },
  featuredReadTime: {
    color: '#FFF',
    fontSize: 12,
    marginTop: 6,
    opacity: 0.8,
  },
  grid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  gridCard: {
    width: (width - 60) / 2,
    backgroundColor: '#FFF',
    borderRadius: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E2D8F7',
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  gridImg: {
    width: '100%',
    height: 100,
    backgroundColor: '#F3EDF9',
  },
  gridInfo: {
    padding: 12,
  },
  gridTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#333',
    lineHeight: 17,
    marginBottom: 4,
  },
  gridSummary: {
    fontSize: 11,
    color: '#888',
    lineHeight: 15,
    marginBottom: 6,
  },
  gridReadTime: {
    fontSize: 10,
    color: '#7B5EA7',
    fontWeight: '700',
  },
  articlesCount: {
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
  articlesCountText: {
    fontSize: 13,
    color: '#AAA',
    fontWeight: '600',
  },
  // Article Detail
  articleDetail: {
    paddingBottom: 40,
  },
  articleDetailImg: {
    width: '100%',
    height: 200,
    backgroundColor: '#F3EDF9',
  },
  articleDetailTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#333',
    paddingHorizontal: 20,
    paddingTop: 20,
    lineHeight: 32,
  },
  articleMeta: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 15,
    gap: 15,
  },
  articleMetaText: {
    fontSize: 13,
    color: '#7B5EA7',
    fontWeight: '700',
  },
  articleDetailContent: {
    fontSize: 16,
    color: '#444',
    lineHeight: 26,
    paddingHorizontal: 20,
  },
  articleDisclaimer: {
    margin: 20,
    padding: 16,
    backgroundColor: '#FFF8E1',
    borderRadius: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#FFC107',
  },
  disclaimerText: {
    fontSize: 13,
    color: '#8D6E00',
    lineHeight: 18,
    fontWeight: '600',
  },
});

export default ContentScreen;
