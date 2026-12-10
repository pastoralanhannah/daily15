/* Daily 15: the routine, the coaching text and the stick-figure poses.
   Doses are rep-based and sized to fit about 15 minutes. Change them here.
   phases: what the coach says and how many seconds each part of one rep takes. */

const SCREEN = {
  date: "2026-12-09",
  label: "TPI screen, Dec 9, 2026",
  handicap: 31,
  limits: [
    "S-posture at setup, poor pelvic tilt control",
    "Thoracic rotation 45° each way",
    "Tight lats (shoulder flexion 120–170°)",
    "Shoulder external rotation under 90° both sides",
    "Hip rotation: right (backswing) and left (downswing)",
    "Single-leg balance, eyes closed: 0–5 s each side (goal 16+)",
    "Toe touch: failed",
    "Overhead squat: only without the club"
  ],
  strengths: ["Wrists", "Forearms", "Neck", "Glutes"]
};

const MOVES = [
  {
    id: "catcamel", name: "Cat-camel", short: "Spine control",
    dose: "10 slow reps", reps: 10, sides: "none",
    phases: [{ say: "Round", sec: 3 }, { say: "Arch", sec: 3 }],
    setup: "Hands and knees. Hands under shoulders, knees under hips.",
    steps: [
      "Start on hands and knees on your mat, hands under shoulders and knees under hips.",
      "Breathe out and round your back up toward the ceiling, tucking your tailbone and letting your head drop.",
      "Breathe in and slowly let your belly sink, lifting your tailbone and chest so your back arches.",
      "Move one segment at a time, like a wave going through your spine."
    ],
    feel: "A gentle stretch along your whole back. It should feel smooth, not forced.",
    avoid: "Rushing, or bending only at the neck and low back. Make the middle of your back move too.",
    why: "Your screen showed an S-posture at setup. This teaches you to feel the difference between a rounded and an arched spine, so you can find neutral at address.",
    video: "cat camel exercise",
    fig: "side"
  },
  {
    id: "pelvic", name: "Pelvic tilts in golf posture", short: "Pelvis control",
    dose: "12 reps", reps: 12, sides: "none",
    phases: [{ say: "Tip forward", sec: 2 }, { say: "Tuck under", sec: 2 }],
    setup: "Stand up and take your golf posture: hinge at the hips, soft knees, arms crossed on your chest.",
    steps: [
      "Take your address posture without a club: feet hip-width, hinge forward from the hips, knees soft. Cross your arms on your chest.",
      "Tip your pelvis forward so your belt buckle points down and your low back arches a little.",
      "Tuck your pelvis under so your belt buckle points forward and your low back flattens.",
      "Keep your chest and upper back still. Only the pelvis moves. Finish each set by stopping in the middle: that's your neutral setup."
    ],
    feel: "Your low back and the front of your hips working. Small movement is fine.",
    avoid: "Moving your shoulders or standing up out of posture. If it's hard, put a hand on your low back to feel it.",
    why: "Pelvic tilt control was one of your weak spots. Being able to set your pelvis in neutral fixes the S-posture and lets your hips turn freely.",
    video: "TPI pelvic tilt golf posture",
    fig: "side"
  },
  {
    id: "deadbug", name: "Dead bugs", short: "Core stability",
    dose: "8 each side, alternating", reps: 16, sides: "alternate",
    phases: [{ say: "Reach", sec: 3 }, { say: "Back", sec: 2 }],
    setup: "Lie on your back. Arms up to the ceiling, knees bent over hips at 90 degrees.",
    steps: [
      "Lie on your back. Reach both arms straight to the ceiling and lift your knees so they're over your hips, bent at 90 degrees.",
      "Press your low back gently into the mat and keep it there the whole time.",
      "Slowly reach your right arm overhead and straighten your left leg toward the floor at the same time.",
      "Bring them back and repeat with the left arm and right leg. Breathe out as you reach."
    ],
    feel: "Your stomach muscles working hard to keep your back flat.",
    avoid: "Letting your low back arch off the mat. If it does, don't reach as far.",
    why: "Your core keeps your pelvis and spine steady while arms and legs move. That's what holds your posture through the swing.",
    video: "dead bug exercise",
    fig: "side"
  },
  {
    id: "openbook", name: "Open books", short: "Upper back rotation",
    dose: "8 each side", reps: 8, sides: "both",
    phases: [{ say: "Open", sec: 3 }, { say: "Hold", sec: 2 }, { say: "Close", sec: 2 }],
    setup: "Lie on your side, knees bent in front of you, arms straight out together.",
    steps: [
      "Lie on your side with your head on a pillow or folded towel. Bend your hips and knees to 90 degrees, stacked on top of each other.",
      "Reach both arms straight out in front of you, palms together.",
      "Keeping your knees together and on the floor, sweep your top arm up and over to the other side, following your hand with your eyes.",
      "Let your chest open toward the ceiling, breathe out, hold, then close the book slowly."
    ],
    feel: "A stretch through your chest and the middle of your back.",
    avoid: "Letting your knees come apart or lift. That turns it into a low-back twist.",
    why: "Your thoracic rotation is 45° each way. More turn in your upper back gives you a fuller backswing without swaying or overusing your low back.",
    video: "open book thoracic rotation",
    fig: "top",
    sideLabel: s => s === "R" ? "Lying on your left side" : "Lying on your right side"
  },
  {
    id: "tspine", name: "Quadruped T-spine rotations", short: "Upper back rotation",
    dose: "8 each side", reps: 8, sides: "both",
    phases: [{ say: "Rotate up", sec: 3 }, { say: "Down", sec: 2 }],
    setup: "Hands and knees. Put one hand behind your head.",
    steps: [
      "Start on hands and knees. Sit your hips back a little toward your heels to lock your low back.",
      "Put one hand behind your head.",
      "Rotate that elbow down toward your other wrist.",
      "Then rotate it up toward the ceiling as far as you can, following with your eyes. Keep your hips still."
    ],
    feel: "Your upper back turning, with your hips staying quiet.",
    avoid: "Shifting your hips or just flapping the elbow. The chest should turn.",
    why: "Same target as open books, in a position that teaches your upper body to turn while your hips stay put: the separation a good backswing needs.",
    video: "quadruped thoracic rotation",
    fig: "side",
    sideLabel: s => s === "R" ? "Right hand behind head" : "Left hand behind head"
  },
  {
    id: "hips", name: "90/90 hip switches", short: "Hip rotation",
    dose: "10 switches", reps: 10, sides: "none",
    phases: [{ say: "Switch", sec: 3 }, { say: "Settle", sec: 2 }],
    setup: "Sit on the mat, hands behind you, feet wide, knees bent.",
    steps: [
      "Sit on the floor with your hands behind you for support, feet wider than your hips and knees bent.",
      "Let both knees drop to the right so both legs make 90-degree angles.",
      "Sit tall, then lift your knees and swing them over to the left, like windshield wipers.",
      "Each switch counts as one. Go slowly and use your hands as much as you need."
    ],
    feel: "The outside of one hip and the inside of the other working and stretching.",
    avoid: "Forcing the knees to the floor. Go only as far as is comfortable.",
    why: "Your screen showed limited hip rotation: the right hip for loading on the backswing and the left hip for turning through on the downswing. This trains both.",
    video: "90 90 hip switch",
    fig: "front"
  },
  {
    id: "lats", name: "Lat stretch on a bench", short: "Lats and shoulders",
    dose: "3 holds of 20 seconds", reps: 3, sides: "none", hold: true,
    phases: [{ say: "Sink back and breathe", sec: 20 }, { say: "Ease up", sec: 8 }],
    setup: "Kneel facing a bench. Elbows on the bench, hands together behind your head.",
    steps: [
      "Kneel on your mat facing a bench, couch or chair seat.",
      "Put your elbows on the edge of the bench, shoulder-width apart, and bring your palms together behind your head.",
      "Keep your stomach slightly tight and sink your hips back toward your heels, letting your chest drop toward the floor.",
      "Hold and breathe slowly. Ease up between holds."
    ],
    feel: "A stretch along the sides of your back and under your arms.",
    avoid: "Arching your low back to fake it. Keep the ribs tucked.",
    why: "Tight lats (shoulder flexion 120–170°) pull your back into an arch, feeding the S-posture, and stop you getting the club overhead in the squat test.",
    video: "lat stretch bench elbows",
    fig: "side"
  },
  {
    id: "wallslide", name: "Wall slides", short: "Shoulders and posture",
    dose: "10 slow reps", reps: 10, sides: "none",
    phases: [{ say: "Slide up", sec: 3 }, { say: "Down", sec: 3 }],
    setup: "Stand with your back against a wall, arms in a goalpost shape.",
    steps: [
      "Stand with your heels a few inches from a wall. Back of the head, upper back and backside touch the wall.",
      "Make a goalpost: elbows bent 90 degrees at shoulder height, backs of the arms and hands as close to the wall as you can.",
      "Slowly slide your arms up the wall into a Y, keeping contact.",
      "Slide back down, squeezing your shoulder blades down and together."
    ],
    feel: "Work between your shoulder blades and a stretch in the front of your shoulders.",
    avoid: "Arching your low back off the wall. Only go as high as you can keep contact.",
    why: "Your shoulders rotate out less than 90°. Wall slides open the shoulders and upper back so the arms can set at the top of the swing.",
    video: "wall slides exercise",
    fig: "front"
  },
  {
    id: "balance", name: "Single-leg balance", short: "Balance",
    dose: "1 minute each leg, eyes closed", reps: 0, sides: "both", balance: true,
    setup: "Stand near a wall or counter. Lift one foot.",
    steps: [
      "Stand near a counter or wall so you can catch yourself.",
      "Lift one foot off the floor, arms crossed or at your sides.",
      "Tap the screen to start, then close your eyes.",
      "Tap anywhere as soon as your foot touches down or you grab the counter. Keep trying until the minute is up."
    ],
    feel: "Your foot and ankle making lots of small corrections. That's the training.",
    avoid: "Holding the counter the whole time. Short, honest attempts are better.",
    why: "You held 0–5 seconds with eyes closed. The goal is 16+. Better balance means a steadier lower body and more consistent contact.",
    video: "single leg balance eyes closed",
    fig: "front",
    sideLabel: s => s === "R" ? "Standing on your right leg" : "Standing on your left leg"
  }
];

/* ---------- Stick-figure poses (viewBox 0 0 200 140, floor at y=124) ----------
   n* = near limbs (drawn bright), f* = far limbs (drawn grey).
   frames: { p: pose, move: seconds to get there, hold: seconds to stay }. */

const quadBase = {
  head: [146, 84], neck: [130, 80], mid: [100, 80], hip: [70, 80],
  nEl: [131, 102], nHa: [132, 123], fEl: [127, 102], fHa: [127, 123],
  nKn: [72, 123], nFt: [42, 124], fKn: [68, 123], fFt: [38, 124]
};
const golfBase = {
  head: [138, 36], neck: [128, 42], mid: [108, 56], hip: [91, 72],
  nEl: [126, 54], nHa: [138, 50], fEl: [122, 56], fHa: [134, 52],
  nKn: [110, 98], nFt: [104, 124], fKn: [106, 98], fFt: [100, 124]
};
const bugBase = {
  head: [28, 110], neck: [42, 114], mid: [68, 116], hip: [95, 116],
  nEl: [44, 92], nHa: [46, 70], fEl: [40, 92], fHa: [42, 70],
  nKn: [96, 88], nFt: [122, 88], fKn: [92, 88], fFt: [118, 88]
};
const bookBase = {
  head: [26, 66], neck: [42, 64], mid: [76, 64], hip: [110, 64],
  nEl: [46, 88], nHa: [48, 110], fEl: [44, 88], fHa: [46, 112],
  nKn: [138, 92], nFt: [112, 114], fKn: [134, 96], fFt: [108, 118]
};
const sitBase = {
  head: [100, 58], neck: [100, 72], mid: [100, 94], hip: [100, 116],
  nSh: [112, 75], fSh: [88, 75], nHip: [108, 118], fHip: [92, 118],
  nEl: [124, 98], nHa: [130, 123], fEl: [76, 98], fHa: [70, 123]
};
const kneelBase = {
  head: [136, 78], neck: [126, 86], mid: [100, 88], hip: [76, 92],
  nEl: [150, 86], nHa: [136, 70], fEl: [146, 86], fHa: [132, 70],
  nKn: [70, 124], nFt: [38, 124], fKn: [66, 124], fFt: [34, 124]
};
const standBase = {
  head: [100, 30], neck: [100, 42], mid: [100, 60], hip: [100, 80],
  nSh: [112, 44], fSh: [88, 44], nHip: [107, 82], fHip: [93, 82],
  nKn: [109, 103], nFt: [110, 124], fKn: [91, 103], fFt: [90, 124]
};
const P = (base, over) => Object.assign({}, base, over);

const FIGS = {
  catcamel: { props: ["floor"], frames: [
    { p: P(quadBase, { mid: [100, 60], head: [140, 98], neck: [129, 82] }), move: 2.2, hold: 0.8 },
    { p: P(quadBase, { mid: [100, 94], head: [149, 70], neck: [131, 78] }), move: 2.2, hold: 0.8 }
  ]},
  pelvic: { props: ["floor"], frames: [
    { p: P(golfBase, { hip: [88, 69], mid: [111, 61] }), move: 1.4, hold: 0.6 },
    { p: P(golfBase, { hip: [95, 76], mid: [106, 51] }), move: 1.4, hold: 0.6 }
  ]},
  deadbug: { props: ["floor"], frames: [
    { p: bugBase, move: 1.4, hold: 0.4 },
    { p: P(bugBase, { nEl: [22, 108], nHa: [4, 104], nKn: [122, 108], nFt: [150, 114] }), move: 2, hold: 0.6 },
    { p: bugBase, move: 1.4, hold: 0.4 },
    { p: P(bugBase, { fEl: [20, 108], fHa: [2, 104], fKn: [120, 108], fFt: [148, 114] }), move: 2, hold: 0.6 }
  ]},
  openbook: { props: ["mat"], frames: [
    { p: bookBase, move: 1.4, hold: 0.6 },
    { p: P(bookBase, { nEl: [44, 70], nHa: [45, 74], head: [26, 63] }), move: 1.2, hold: 0 },
    { p: P(bookBase, { nEl: [44, 40], nHa: [46, 16], head: [27, 58] }), move: 1.2, hold: 1.6 },
    { p: P(bookBase, { nEl: [44, 70], nHa: [45, 74], head: [26, 63] }), move: 1.2, hold: 0 }
  ]},
  tspine: { props: ["floor"], frames: [
    { p: P(quadBase, { nEl: [118, 106], nHa: [138, 84], head: [145, 88] }), move: 1.6, hold: 0.5 },
    { p: P(quadBase, { nEl: [124, 50], nHa: [141, 72], head: [144, 74] }), move: 2.2, hold: 0.8 }
  ]},
  hips: { props: ["floor"], frames: [
    { p: P(sitBase, { nKn: [148, 110], nFt: [130, 124], fKn: [116, 114], fFt: [80, 124], head: [102, 58] }), move: 1.8, hold: 0.8 },
    { p: P(sitBase, { nKn: [120, 90], nFt: [124, 124], fKn: [80, 90], fFt: [76, 124] }), move: 1.4, hold: 0 },
    { p: P(sitBase, { nKn: [84, 114], nFt: [120, 124], fKn: [52, 110], fFt: [70, 124], head: [98, 58] }), move: 1.4, hold: 0.8 },
    { p: P(sitBase, { nKn: [120, 90], nFt: [124, 124], fKn: [80, 90], fFt: [76, 124] }), move: 1.8, hold: 0 }
  ]},
  lats: { props: ["floor", "bench"], frames: [
    { p: kneelBase, move: 2, hold: 1 },
    { p: P(kneelBase, { hip: [60, 104], mid: [94, 98], neck: [122, 96], head: [133, 92], nHa: [138, 80], fHa: [134, 80] }), move: 2.4, hold: 3 }
  ]},
  wallslide: { props: ["floor", "wall"], frames: [
    { p: P(standBase, { nEl: [130, 46], nHa: [129, 22], fEl: [70, 46], fHa: [71, 22] }), move: 2.2, hold: 0.6 },
    { p: P(standBase, { nEl: [121, 27], nHa: [129, 4], fEl: [79, 27], fHa: [71, 4] }), move: 2.2, hold: 0.6 }
  ]},
  balance: { props: ["floor"], frames: [
    { p: P(standBase, { nEl: [118, 62], nHa: [114, 78], fEl: [82, 62], fHa: [86, 78] }), move: 1.4, hold: 0.8 },
    { p: P(standBase, { nEl: [120, 61], nHa: [117, 77], fEl: [81, 61], fHa: [84, 77], fKn: [96, 103], fFt: [98, 124], nKn: [118, 92], nFt: [115, 111], head: [101, 30], neck: [100.5, 42] }), move: 1.6, hold: 2.2 },
    { p: P(standBase, { nEl: [120, 61], nHa: [117, 77], fEl: [81, 61], fHa: [84, 77], fKn: [96, 103], fFt: [98, 124], nKn: [118, 92], nFt: [115, 111], head: [99, 30], neck: [99.5, 42] }), move: 1.2, hold: 1.6 }
  ]}
};
