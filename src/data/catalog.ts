import type {
  BreathingPattern,
  GuidedSession,
  MoodMeta,
  SessionCategory,
  SoundscapeCategoryMeta,
  SoundscapeChannelMeta,
  SoundscapeMix,
} from '../types';

export const HERO_COURTYARD_IMAGE =
  '/src/assets/images/hero_courtyard_light_1795871623950.jpg';
export const CLAY_STILLNESS_IMAGE =
  '/src/assets/images/session_clay_stillness_1795871624417.jpg';
export const CANYON_MIST_IMAGE =
  '/src/assets/images/session_canyon_mist_1795871624531.jpg';
export const DUSK_HEARTH_IMAGE =
  '/src/assets/images/session_dusk_hearth_1795871626392.jpg';

export const SESSION_CATEGORIES: SessionCategory[] = [
  'Morning',
  'Calm',
  'Focus',
  'Body',
  'Sleep',
];

export const EMPTY_SOUNDSCAPE_MIX: SoundscapeMix = {
  whiteNoise: 0,
  pinkNoise: 0,
  brownNoise: 0,
  greenNoise: 0,
  rain: 0,
  oceanWaves: 0,
  flowingStream: 0,
  wind: 0,
  clairDeLune: 0,
  moonlightSonata: 0,
  binauralAlpha: 0,
  binauralTheta: 0,
  binauralDelta: 0,
  ambientDrift: 0,
  ambientStrings: 0,
  drone: 0,
};

export function createMix(overrides: Partial<SoundscapeMix>): SoundscapeMix {
  return {
    ...EMPTY_SOUNDSCAPE_MIX,
    ...overrides,
  };
}

export const DEFAULT_SOUNDSCAPE_MIX: SoundscapeMix = createMix({
  rain: 0.35,
  ambientDrift: 0.28,
});

export const SOUNDSCAPE_CATEGORIES: SoundscapeCategoryMeta[] = [
  {
    id: 'calm-noise',
    label: 'Calm Noise',
    shortLabel: 'Calm Noise',
    summary:
      'Steady, consistent noise profiles that mask distractions and help your mind settle for focus or rest.',
  },
  {
    id: 'nature',
    label: 'Nature Sounds',
    shortLabel: 'Nature',
    summary:
      'Organic rainfall, rolling ocean waves, and flowing water that can lower heart rate, ease stress, and bring grounded calm into your space.',
  },
  {
    id: 'classical',
    label: 'Classical Music',
    shortLabel: 'Classical',
    summary:
      'Gentle piano interpretations of beloved pieces like Clair de Lune and Moonlight Sonata—often helpful for lowering stress hormones and easing anxiety.',
  },
  {
    id: 'binaural',
    label: 'Binaural Beats',
    shortLabel: 'Binaural',
    summary:
      'Two slightly different pure tones played separately in each ear, perceived by the brain as a single calming beat for focus, meditation, or anxiety relief.',
    headphonesRequired: true,
  },
  {
    id: 'ambient',
    label: 'Ambient Music',
    shortLabel: 'Ambient',
    summary:
      'Atmospheric soundscapes without strong melodies or lyrics—inspired by Brian Eno, Sigur Rós, and Max Richter—ideal for relaxing, focusing, or unwinding.',
  },
];

export const SOUNDSCAPE_CHANNELS: SoundscapeChannelMeta[] = [
  // 1. Calm Noise
  {
    id: 'whiteNoise',
    category: 'calm-noise',
    label: 'White Noise',
    detailLabel: 'Full spectrum',
    description:
      'Masks background noise in busy spaces with a steady, consistent wash that makes it easier to concentrate or sleep.',
  },
  {
    id: 'pinkNoise',
    category: 'calm-noise',
    label: 'Pink Noise',
    detailLabel: 'Balanced & soft',
    description:
      'Softer and more balanced than white noise; gently supports deeper rest by helping slow down brainwave activity.',
  },
  {
    id: 'brownNoise',
    category: 'calm-noise',
    label: 'Brown Noise',
    detailLabel: 'Deep rumble',
    description:
      'A deeper, richer tone like distant thunder or a steady waterfall—particularly soothing and grounding.',
  },
  {
    id: 'greenNoise',
    category: 'calm-noise',
    label: 'Green Noise',
    detailLabel: 'Natural mid-band',
    description:
      'Blends gentle natural mid-frequencies reminiscent of wind moving through trees and distant surf.',
  },

  // 2. Nature Sounds
  {
    id: 'rain',
    category: 'nature',
    label: 'Soft Rain',
    detailLabel: 'Courtyard rain',
    description:
      'Steady, warm rainfall across stone that softens sudden room sounds and eases tension.',
  },
  {
    id: 'oceanWaves',
    category: 'nature',
    label: 'Ocean Waves',
    detailLabel: 'Rolling surf',
    description:
      'Slow rhythmic waves advancing and receding to pace your breathing naturally.',
  },
  {
    id: 'flowingStream',
    category: 'nature',
    label: 'Flowing Stream',
    detailLabel: 'Mountain brook',
    description:
      'Gentle moving water over smooth river stones for clear, grounded presence.',
  },
  {
    id: 'wind',
    category: 'nature',
    label: 'Canyon Wind',
    detailLabel: 'Warm breeze',
    description:
      'Low desert air moving quietly across open hills with a slow natural swell.',
  },

  // 3. Classical Music
  {
    id: 'clairDeLune',
    category: 'classical',
    label: 'Clair de Lune',
    detailLabel: 'Debussy-inspired',
    description:
      'Soft felted piano harmonies inspired by Debussy’s luminous moonlight nocturne for a serene atmosphere.',
  },
  {
    id: 'moonlightSonata',
    category: 'classical',
    label: 'Moonlight Sonata',
    detailLabel: 'Beethoven-inspired',
    description:
      'Slow, meditative C-sharp minor triplets inspired by Beethoven’s Adagio sostenuto to quiet anxious thoughts.',
  },

  // 4. Binaural Beats
  {
    id: 'binauralAlpha',
    category: 'binaural',
    label: 'Alpha Calm Focus',
    detailLabel: '10 Hz · 200/210 Hz',
    description:
      'Gentle 10 Hz stereo beat supporting relaxed alertness, quiet focus, and easing anxious momentum.',
    headphonesRequired: true,
  },
  {
    id: 'binauralTheta',
    category: 'binaural',
    label: 'Theta Meditation',
    detailLabel: '6 Hz · 180/186 Hz',
    description:
      'Deep 6 Hz stereo beat ideal for inward stillness, mindfulness practice, and calm reflection.',
    headphonesRequired: true,
  },
  {
    id: 'binauralDelta',
    category: 'binaural',
    label: 'Delta Deep Rest',
    detailLabel: '2.5 Hz · 136/138.6 Hz',
    description:
      'Slow 2.5 Hz stereo pulse designed for evening decompression and restorative sleep readiness.',
    headphonesRequired: true,
  },

  // 5. Ambient Music
  {
    id: 'ambientDrift',
    category: 'ambient',
    label: 'Stillness Drift',
    detailLabel: 'Minimalist pads',
    description:
      'Slowly evolving atmospheric chords and subtle distant tones inspired by Brian Eno’s ambient works.',
  },
  {
    id: 'ambientStrings',
    category: 'ambient',
    label: 'Horizon Strings',
    detailLabel: 'Swelling atmosphere',
    description:
      'Warm, cinematic bowed swells inspired by Max Richter and Sigur Rós that unwind the mind without lyrics.',
  },
  {
    id: 'drone',
    category: 'ambient',
    label: 'Harmonic Drone',
    detailLabel: '136.1 Hz fifths',
    description:
      'Continuous resonant low-register fifths with gentle breathing modulation for unhurried meditation.',
  },
];

export const MOODS: MoodMeta[] = [
  {
    id: 'grounded',
    label: 'Grounded',
    description: 'Steady and present',
    recommendedCategory: 'Focus',
  },
  {
    id: 'calm',
    label: 'Calm',
    description: 'Quiet and unhurried',
    recommendedCategory: 'Morning',
  },
  {
    id: 'grateful',
    label: 'Grateful',
    description: 'Warm and open',
    recommendedCategory: 'Morning',
  },
  {
    id: 'restless',
    label: 'Restless',
    description: 'Scattered or busy mind',
    recommendedCategory: 'Calm',
  },
  {
    id: 'tense',
    label: 'Tense',
    description: 'Holding stress in the body',
    recommendedCategory: 'Body',
  },
  {
    id: 'tired',
    label: 'Tired',
    description: 'Low energy or ready to rest',
    recommendedCategory: 'Sleep',
  },
];

export const GUIDED_SESSIONS: GuidedSession[] = [
  {
    id: 'morning-courtyard-grounding',
    title: 'Morning Courtyard Grounding',
    subtitle: 'Arrive in the body before the day accelerates',
    description:
      'A steady, unhurried opening practice that anchors attention in posture, natural breath, and one clear intention for the hours ahead.',
    category: 'Morning',
    durationMinutes: 7,
    coverImage: HERO_COURTYARD_IMAGE,
    coverAlt: 'Sunlit terracotta plaster and limestone courtyard at morning hour',
    fallbackTone: 'terracotta',
    recommendedMoods: ['calm', 'grateful'],
    audioLabel: 'Flowing Stream & Stillness Drift',
    defaultMix: createMix({ flowingStream: 0.36, ambientDrift: 0.3 }),
    cues: [
      {
        atProgress: 0,
        heading: 'Settle into posture',
        instruction:
          'Find a comfortable seat. Let your spine lengthen naturally while your shoulders drop away from your ears.',
      },
      {
        atProgress: 0.18,
        heading: 'Notice contact points',
        instruction:
          'Feel the steady support beneath you—feet on the floor, weight resting evenly, nothing to brace against.',
      },
      {
        atProgress: 0.38,
        heading: 'Follow three unhurried breaths',
        instruction:
          'Breathe in softly through the nose, and let each exhale lengthen just a fraction without forcing.',
      },
      {
        atProgress: 0.6,
        heading: 'Widen into sound and light',
        instruction:
          'Allow sounds around you to come and go like passing air across an open courtyard. Stay anchored in your breath.',
      },
      {
        atProgress: 0.82,
        heading: 'Choose one quiet intention',
        instruction:
          'Ask softly: what quality would serve you today—patience, curiosity, or steadiness? Carry that gently forward.',
      },
    ],
  },
  {
    id: 'clay-vessel-stress-release',
    title: 'Unwind & Soften Tension',
    subtitle: 'Quiet a racing mind in five restorative minutes',
    description:
      'Designed for busy afternoons when thoughts pile up. Uses slow exhalations and jaw-to-shoulder release to shift out of urgency.',
    category: 'Calm',
    durationMinutes: 5,
    coverImage: CLAY_STILLNESS_IMAGE,
    coverAlt: 'Handmade terracotta ceramic bowl and smooth river stones on travertine',
    fallbackTone: 'stone',
    recommendedMoods: ['restless', 'tense'],
    audioLabel: 'Soft Rain & Clair de Lune',
    defaultMix: createMix({ rain: 0.4, clairDeLune: 0.35 }),
    cues: [
      {
        atProgress: 0,
        heading: 'Pause the momentum',
        instruction:
          'For the next five minutes, nothing needs to be solved or answered. Rest your hands open on your lap.',
      },
      {
        atProgress: 0.22,
        heading: 'Release the jaw and brow',
        instruction:
          'Unclench your back teeth, soften the space between your eyebrows, and let your tongue rest lightly.',
      },
      {
        atProgress: 0.45,
        heading: 'Lengthen the exhale',
        instruction:
          'Inhale naturally, then exhale slowly as if misting a cool window. Let tension drain down with every breath out.',
      },
      {
        atProgress: 0.72,
        heading: 'Observe thoughts without chasing',
        instruction:
          'When a task or worry appears, quietly label it "thinking" and return to the warmth of your breath.',
      },
      {
        atProgress: 0.9,
        heading: 'Return with steadiness',
        instruction:
          'Take one full breath in, gently wiggle your fingers, and notice the small pocket of space you just created.',
      },
    ],
  },
  {
    id: 'sandstone-horizon-focus',
    title: 'Clear Horizon Focus',
    subtitle: 'Single-pointed breath anchor before deep work',
    description:
      'Sharpens concentration without strain by counting gentle breath cycles and training calm return whenever attention drifts.',
    category: 'Focus',
    durationMinutes: 10,
    coverImage: CANYON_MIST_IMAGE,
    coverAlt: 'Quiet red sandstone desert hills and mesas in soft morning mist',
    fallbackTone: 'terracotta',
    recommendedMoods: ['grounded', 'restless'],
    audioLabel: 'Green Noise & Alpha Binaural',
    defaultMix: createMix({ greenNoise: 0.32, binauralAlpha: 0.25 }),
    cues: [
      {
        atProgress: 0,
        heading: 'Establish an alert seat',
        instruction:
          'Sit upright and balanced—awake yet relaxed. Soften your gaze on a single point or gently close your eyes.',
      },
      {
        atProgress: 0.16,
        heading: 'Locate the breath anchor',
        instruction:
          'Notice where the breath feels clearest: the cool air at the nostrils or the steady rise of the ribs.',
      },
      {
        atProgress: 0.36,
        heading: 'Count from one to five',
        instruction:
          'Silently count "one" on the exhale, up to "five", then begin again at one. If you lose count, simply restart with kindness.',
      },
      {
        atProgress: 0.62,
        heading: 'Rest in continuous awareness',
        instruction:
          'Let go of counting now. Simply feel the full arc of each inhale, the tiny still turn, and the full exhale.',
      },
      {
        atProgress: 0.85,
        heading: 'Bring clarity to your next step',
        instruction:
          'Picture the single task you want to give your full attention to next. Open your eyes slowly when the closing bowl fades.',
      },
    ],
  },
  {
    id: 'earth-body-scan',
    title: 'Head-to-Toe Body Scan',
    subtitle: 'Systematic physical release from crown to soles',
    description:
      'A gentle somatic check-in that invites awareness through each area of the body, dissolving held tightness without effort.',
    category: 'Body',
    durationMinutes: 12,
    coverImage: CLAY_STILLNESS_IMAGE,
    coverAlt: 'Terracotta singing bowl and smooth dark stones in diffused light',
    fallbackTone: 'sage',
    recommendedMoods: ['tense', 'tired'],
    audioLabel: 'Ocean Waves & Horizon Strings',
    defaultMix: createMix({ oceanWaves: 0.38, ambientStrings: 0.32 }),
    cues: [
      {
        atProgress: 0,
        heading: 'Arrive in the body',
        instruction:
          'Lie down or sit supported. Let the full weight of your body sink slightly heavier into the surface underneath.',
      },
      {
        atProgress: 0.18,
        heading: 'Face, neck, and shoulders',
        instruction:
          'Bring warm curiosity to your forehead, eyes, and throat. On your next exhale, invite the shoulders to soften half an inch.',
      },
      {
        atProgress: 0.38,
        heading: 'Chest, back, and hands',
        instruction:
          'Sense the quiet movement of your ribs and upper back. Notice warmth or tingling in your palms and fingertips.',
      },
      {
        atProgress: 0.58,
        heading: 'Belly and lower back',
        instruction:
          'Allow the abdomen to soften completely so each breath can drop deeper without guarding.',
      },
      {
        atProgress: 0.78,
        heading: 'Legs, ankles, and feet',
        instruction:
          'Trace awareness down through your knees, calves, and soles of the feet. Let both legs rest entirely heavy.',
      },
      {
        atProgress: 0.92,
        heading: 'Whole-body stillness',
        instruction:
          'Feel the entire body breathing as one connected field before gently returning to the room.',
      },
    ],
  },
  {
    id: 'dusk-hearth-wind-down',
    title: 'Dusk Hearth Wind-Down',
    subtitle: 'Let the day settle before sleep',
    description:
      'An evening decompression session that closes open mental loops, softens sensory stimulation, and prepares the nervous system for deep rest.',
    category: 'Sleep',
    durationMinutes: 15,
    coverImage: DUSK_HEARTH_IMAGE,
    coverAlt: 'Twilight adobe meditation alcove lit by warm amber lantern glow',
    fallbackTone: 'dusk',
    recommendedMoods: ['tired', 'restless'],
    audioLabel: 'Pink Noise & Moonlight Sonata',
    defaultMix: createMix({ pinkNoise: 0.32, moonlightSonata: 0.36 }),
    cues: [
      {
        atProgress: 0,
        heading: 'Close the day gently',
        instruction:
          'Dim your surroundings and get completely comfortable. Whatever remains unfinished can safely wait until tomorrow.',
      },
      {
        atProgress: 0.2,
        heading: 'Three releasing sighs',
        instruction:
          'Take a slow breath in through the nose, and exhale softly through the mouth, letting the body settle deeper.',
      },
      {
        atProgress: 0.42,
        heading: 'Name one quiet moment',
        instruction:
          'Recall one ordinary detail from today worth appreciating—a warm drink, a kind exchange, or simply reaching evening.',
      },
      {
        atProgress: 0.66,
        heading: 'Soften into dark stillness',
        instruction:
          'Let your breath find its slowest, lightest rhythm. Follow the gentle evening soundscape without needing to stay alert.',
      },
      {
        atProgress: 0.86,
        heading: 'Rest without effort',
        instruction:
          'Allow the mind to grow quiet and spacious. Drift naturally into stillness as the soundscape holds the room.',
      },
    ],
  },
  {
    id: 'three-minute-midday-reset',
    title: 'Three-Minute Midday Reset',
    subtitle: 'Brief posture, breath, and perspective recalibration',
    description:
      'A concise bridge between meetings or tasks. Three simple minutes to step out of autopilot and reconnect with calm presence.',
    category: 'Calm',
    durationMinutes: 3,
    coverImage: HERO_COURTYARD_IMAGE,
    coverAlt: 'Warm sunlit courtyard wall with olive tree shadows',
    fallbackTone: 'terracotta',
    recommendedMoods: ['restless', 'tense', 'tired'],
    audioLabel: 'Brown Noise & Soft Rain',
    defaultMix: createMix({ brownNoise: 0.3, rain: 0.26 }),
    cues: [
      {
        atProgress: 0,
        heading: 'Minute 1 — Notice what is here',
        instruction:
          'Step back from the screen. Notice the pace of your thoughts and any tightness in your shoulders without judging it.',
      },
      {
        atProgress: 0.35,
        heading: 'Minute 2 — Gather at the breath',
        instruction:
          'Bring all your attention to the physical sensation of breathing in and breathing out—steady, simple, right now.',
      },
      {
        atProgress: 0.7,
        heading: 'Minute 3 — Expand back out',
        instruction:
          'Widen awareness to your whole posture and the room around you, ready to re-enter your day unhurried.',
      },
    ],
  },
  {
    id: 'gratitude-warmth-practice',
    title: 'Warmth & Appreciation',
    subtitle: 'Cultivate quiet steadiness and goodwill',
    description:
      'A heart-centered mindfulness practice rooted in warm attention toward yourself and one person who supports your life.',
    category: 'Morning',
    durationMinutes: 8,
    coverImage: CANYON_MIST_IMAGE,
    coverAlt: 'Warm golden sunrise mist across layered sandstone canyon',
    fallbackTone: 'stone',
    recommendedMoods: ['grateful', 'calm', 'grounded'],
    audioLabel: 'Clair de Lune & Canyon Wind',
    defaultMix: createMix({ clairDeLune: 0.38, wind: 0.2 }),
    cues: [
      {
        atProgress: 0,
        heading: 'Rest a hand over the chest',
        instruction:
          'Feel the quiet warmth of your own hand or simply rest attention around the center of the chest as you breathe.',
      },
      {
        atProgress: 0.25,
        heading: 'Offer steadiness to yourself',
        instruction:
          'Silently repeat at your own pace: May I meet today with ease. May I be steady and kind with myself.',
      },
      {
        atProgress: 0.55,
        heading: 'Bring someone to mind',
        instruction:
          'Picture someone whose presence brings warmth to your life. Wish them ease, health, and quiet joy.',
      },
      {
        atProgress: 0.82,
        heading: 'Rest in quiet openness',
        instruction:
          'Let the words fade and simply sense the grounded warmth lingering in your breath.',
      },
    ],
  },
  {
    id: 'deep-stillness-sleep-anchor',
    title: 'Slow Breath Into Sleep',
    subtitle: 'Counted downward breaths for quiet nights',
    description:
      'A minimal nocturnal meditation combining slow exhalations with gentle backward counting to quiet late-night overthinking.',
    category: 'Sleep',
    durationMinutes: 10,
    coverImage: DUSK_HEARTH_IMAGE,
    coverAlt: 'Warm lantern light on dark stone walls at twilight',
    fallbackTone: 'dusk',
    recommendedMoods: ['tired', 'tense'],
    audioLabel: 'Soft Rain & Delta Binaural',
    defaultMix: createMix({ rain: 0.42, binauralDelta: 0.28, drone: 0.18 }),
    cues: [
      {
        atProgress: 0,
        heading: 'Settle into the pillow',
        instruction:
          'Let your eyes close softly and allow the weight of your head and jaw to be fully held.',
      },
      {
        atProgress: 0.28,
        heading: 'Count gently downward from ten',
        instruction:
          'With each unhurried exhale, count quietly down from ten to one. Whenever your mind wanders, softly begin again.',
      },
      {
        atProgress: 0.65,
        heading: 'Release the count',
        instruction:
          'Let go of numbers completely. Rest in the soft steady rain and the effortless rise and fall of your breath.',
      },
    ],
  },
];

export const COACH_VOICES: {
  id: 'Kore' | 'Zephyr' | 'Charon' | 'device';
  label: string;
  tone: string;
  isOffline?: boolean;
}[] = [
  { id: 'Kore', label: 'Warm', tone: 'Grounded' },
  { id: 'Zephyr', label: 'Soft', tone: 'Airy' },
  { id: 'Charon', label: 'Deep', tone: 'Steady' },
  { id: 'device', label: 'Device', tone: 'Offline', isOffline: true },
];

export const TIMER_BREATH_PACERS: {
  id: 'off' | 'calm-46' | 'coherent-55' | 'deep-446';
  label: string;
  cadenceLabel: string;
  phases: { label: 'Inhale' | 'Hold' | 'Exhale'; seconds: number }[];
}[] = [
  {
    id: 'off',
    label: 'Off',
    cadenceLabel: 'Bells only',
    phases: [],
  },
  {
    id: 'calm-46',
    label: '4 · 6 Calm',
    cadenceLabel: '4s in · 6s out',
    phases: [
      { label: 'Inhale', seconds: 4 },
      { label: 'Exhale', seconds: 6 },
    ],
  },
  {
    id: 'coherent-55',
    label: '5 · 5 Steady',
    cadenceLabel: '5s in · 5s out',
    phases: [
      { label: 'Inhale', seconds: 5 },
      { label: 'Exhale', seconds: 5 },
    ],
  },
  {
    id: 'deep-446',
    label: '4 · 4 · 6 Deep',
    cadenceLabel: '4s in · 4s hold · 6s out',
    phases: [
      { label: 'Inhale', seconds: 4 },
      { label: 'Hold', seconds: 4 },
      { label: 'Exhale', seconds: 6 },
    ],
  },
];

export const BREATHING_PATTERNS: BreathingPattern[] = [
  {
    id: 'box-breathing',
    name: 'Box Breathing',
    cadenceLabel: '4 · 4 · 4 · 4',
    tagline: 'Balanced nervous system reset',
    description:
      'Equal four-second intervals calm mental noise and restore steady focus under pressure.',
    defaultCycles: 6,
    phases: [
      {
        label: 'Inhale',
        seconds: 4,
        guidance: 'Draw air in smoothly through the nose',
        spokenCues: [
          'Inhale slowly through your nose.',
          'Breathe in.',
        ],
      },
      {
        label: 'Hold',
        seconds: 4,
        guidance: 'Pause gently with soft shoulders',
        spokenCues: ['And hold gently.', 'Hold.'],
      },
      {
        label: 'Exhale',
        seconds: 4,
        guidance: 'Release steadily through the mouth',
        spokenCues: [
          'Breathe out slowly through your mouth.',
          'Breathe out.',
        ],
      },
      {
        label: 'Rest',
        seconds: 4,
        guidance: 'Rest softly in the quiet stillness',
        spokenCues: ['And rest.'],
      },
    ],
  },
  {
    id: 'calming-478',
    name: '4-7-8 Calming Breath',
    cadenceLabel: '4 · 7 · 8',
    tagline: 'Deep relaxation and evening wind-down',
    description:
      'An extended eight-second exhale encourages the body to shift smoothly into rest mode.',
    defaultCycles: 5,
    phases: [
      {
        label: 'Inhale',
        seconds: 4,
        guidance: 'Breathe in quietly through the nose',
        spokenCues: [
          'Inhale slowly through your nose.',
          'Breathe in.',
        ],
      },
      {
        label: 'Hold',
        seconds: 7,
        guidance: 'Hold gently without tension in the jaw',
        spokenCues: ['And hold gently.', 'Hold.'],
      },
      {
        label: 'Exhale',
        seconds: 8,
        guidance: 'Exhale slowly and evenly through the mouth',
        spokenCues: [
          'Breathe out slowly through your mouth.',
          'Breathe out.',
        ],
      },
    ],
  },
  {
    id: 'coherent-resonance',
    name: 'Coherent Resonance',
    cadenceLabel: '5 · 5',
    tagline: 'Smooth rhythmic steadiness',
    description:
      'Continuous five-second inhales and exhales without holds—ideal for gentle daily grounding.',
    defaultCycles: 12,
    phases: [
      {
        label: 'Inhale',
        seconds: 5,
        guidance: 'Expand softly from belly to ribs',
        spokenCues: [
          'Inhale slowly through your nose.',
          'Breathe in.',
        ],
      },
      {
        label: 'Exhale',
        seconds: 5,
        guidance: 'Melt tension on a smooth five-second release',
        spokenCues: [
          'Breathe out slowly through your mouth.',
          'Breathe out.',
        ],
      },
    ],
  },
  {
    id: 'morning-clarity',
    name: 'Morning Clarity',
    cadenceLabel: '4 · 2 · 4',
    tagline: 'Light energizing wake-up rhythm',
    description:
      'A crisp, gentle rhythm that brings fresh oxygen and quiet alertness at the start of the day.',
    defaultCycles: 8,
    phases: [
      {
        label: 'Inhale',
        seconds: 4,
        guidance: 'Fill the lungs cleanly through the nose',
        spokenCues: [
          'Inhale slowly through your nose.',
          'Breathe in.',
        ],
      },
      {
        label: 'Hold',
        seconds: 2,
        guidance: 'Brief buoyant pause at the top',
        spokenCues: ['Hold.'],
      },
      {
        label: 'Exhale',
        seconds: 4,
        guidance: 'Release cleanly through the mouth',
        spokenCues: [
          'Breathe out slowly through your mouth.',
          'Breathe out.',
        ],
      },
    ],
  },
];

export function getMoodMeta(moodId?: string): MoodMeta | undefined {
  return MOODS.find((m) => m.id === moodId);
}
