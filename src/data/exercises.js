// Exercise library. Only bodyweight + the 3-ft loaded bar are used.
// unit: 'reps' | 'sec'.  avoid: body areas for which the move should be swapped out.
// bar: true => uses the loaded bar (gated by the user's reported bar strength).

const E = {};
const add = (id, name, o) => {
  E[id] = {
    id, name, unit: 'reps', bar: false, avoid: [], type: 'main',
    easierId: null, harderId: null, easierText: '', harderText: '',
    ...o,
  };
};

// ---------- WARM-UP / MOBILITY ----------
add('arm_circles', 'Arm Circles', {
  type: 'warmup', unit: 'sec', muscles: ['Shoulders', 'Upper back'],
  technique: ['Stand tall, arms straight out to the sides.', 'Make small circles, then gradually larger.', 'Reverse direction halfway.'],
  mistakes: ['Shrugging the shoulders', 'Arching the lower back'],
  safety: ['Keep movements smooth; stop if the shoulder pinches.'],
  cue: 'Big smooth circles with your arms. Relax your shoulders.',
});
add('hip_circles', 'Hip Circles', {
  type: 'warmup', unit: 'sec', muscles: ['Hips', 'Glutes'],
  technique: ['Hands on hips, feet shoulder-width.', 'Draw large circles with your hips.', 'Switch direction halfway.'],
  mistakes: ['Moving only the knees', 'Locking the knees'],
  safety: ['Keep a soft bend in the knees.'],
  cue: 'Hands on hips. Draw big slow circles, then switch direction.',
});
add('cat_cow', 'Cat-Cow', {
  type: 'warmup', unit: 'reps', muscles: ['Spine', 'Core'],
  technique: ['On hands and knees, wrists under shoulders.', 'Inhale, drop the belly and lift the chest.', 'Exhale, round the back and tuck the chin.'],
  mistakes: ['Rushing the movement', 'Collapsing into the wrists'],
  safety: ['Move within a comfortable range.'], avoid: ['wrist'],
  cue: 'On hands and knees. Round your back, then arch it. Slow breaths.',
});
add('leg_swings', 'Leg Swings', {
  type: 'warmup', unit: 'sec', muscles: ['Hip flexors', 'Hamstrings'],
  technique: ['Hold a wall or stay balanced on one leg.', 'Swing the free leg forward and back with control.', 'Switch legs halfway.'],
  mistakes: ['Swinging with momentum only', 'Leaning the torso'],
  safety: ['Start small and increase the range gradually.'],
  cue: 'Swing one leg forward and back, controlled. Switch halfway.',
});
add('inchworm', 'Inchworm Walk-out', {
  type: 'warmup', unit: 'reps', muscles: ['Hamstrings', 'Shoulders', 'Core'],
  technique: ['Stand, hinge forward, hands to the floor.', 'Walk the hands out to a plank.', 'Walk the feet toward the hands and stand.'],
  mistakes: ['Sagging hips at the plank', 'Forcing straight legs'],
  safety: ['Bend the knees as much as needed.'], avoid: ['wrist', 'shoulder'],
  cue: 'Hinge, walk your hands out to plank, and walk back.',
});
add('march_in_place', 'Marching in Place', {
  type: 'warmup', unit: 'sec', muscles: ['Full body'],
  technique: ['Stand tall, drive knees up alternately.', 'Swing the arms naturally.', 'Keep the pace easy and rhythmic.'],
  mistakes: ['Slouching', 'Stomping heavily'], safety: ['Low impact; ideal for warming up.'],
  cue: 'March on the spot, knees up, arms swinging.',
});

// ---------- SQUAT LADDER ----------
add('chair_squat', 'Sit-to-Stand Squat', {
  muscles: ['Quads', 'Glutes'], avoid: [],
  technique: ['Stand in front of a sturdy chair or low seat, feet shoulder-width.', 'Push hips back and sit down under control.', 'Drive through the whole foot to stand.'],
  mistakes: ['Dropping onto the seat', 'Knees collapsing inward'],
  safety: ['Use a stable seat that will not slide.'],
  harderId: 'bw_squat', harderText: 'Remove the seat: full bodyweight squat.',
  cue: 'Sit back to a chair and stand up. Knees track over your toes.',
});
add('bw_squat', 'Bodyweight Squat', {
  muscles: ['Quads', 'Glutes', 'Core'], avoid: ['knee'],
  technique: ['Feet shoulder-width, toes slightly out.', 'Brace the core, chest tall, sit hips back and down.', 'Drive up through the mid-foot.'],
  mistakes: ['Heels lifting', 'Knees caving in', 'Rounding the back'],
  safety: ['Stop at a depth you control; pain-free range only.'],
  easierId: 'chair_squat', easierText: 'Squat to a chair.',
  harderId: 'bw_pause_squat', harderText: 'Add a 3-second pause at the bottom.',
  cue: 'Keep your chest tall, brace your core, and lower yourself under control.',
});
add('bw_pause_squat', 'Pause Squat', {
  muscles: ['Quads', 'Glutes', 'Core'], avoid: ['knee'],
  technique: ['Squat as normal.', 'Hold the bottom for 3 seconds with a tight torso.', 'Stand up powerfully.'],
  mistakes: ['Relaxing at the bottom', 'Bouncing out of the hole'],
  safety: ['Keep the heels down and the knees tracking the toes.'],
  easierId: 'bw_squat', easierText: 'Drop the pause.',
  harderId: 'bar_zercher_squat', harderText: 'Zercher squat holding the bar in the crook of the elbows.',
  cue: 'Squat down, pause for three seconds, then drive up.',
});
add('bar_zercher_squat', 'Bar Zercher Squat', {
  bar: true, muscles: ['Quads', 'Glutes', 'Core', 'Upper back'], avoid: ['knee', 'back', 'elbow'],
  technique: ['Deadlift the bar to hip height, then hook it into the crook of your elbows (pad with a towel).', 'Keep elbows forward and chest tall.', 'Squat down with control, then stand tall.'],
  mistakes: ['Letting the torso fold forward', 'Rushing the descent'],
  safety: ['Clear space around you. If you cannot hold the bar steadily, lower it and swap to a bodyweight squat.', 'Never bail backwards with the bar.'],
  easierId: 'bw_pause_squat', easierText: 'Pause squat, no bar.',
  cue: 'Bar in the crook of your elbows, chest tall. Squat down under control.',
});

// ---------- LUNGE LADDER ----------
add('split_squat', 'Static Split Squat', {
  muscles: ['Quads', 'Glutes'], avoid: ['knee'],
  technique: ['Step one foot back into a staggered stance.', 'Lower the back knee toward the floor.', 'Press up through the front heel. Finish all reps, then switch.'],
  mistakes: ['Front knee collapsing inward', 'Stance too short'],
  safety: ['Hold a wall for balance if needed.'],
  harderId: 'reverse_lunge', harderText: 'Reverse lunge (step back each rep).',
  cue: 'Staggered stance. Lower the back knee straight down.',
});
add('reverse_lunge', 'Reverse Lunge', {
  muscles: ['Quads', 'Glutes', 'Hamstrings'], avoid: ['knee', 'ankle'],
  technique: ['Step back and lower until both knees are about 90 degrees.', 'Keep the torso tall and front heel planted.', 'Push through the front foot to return.'],
  mistakes: ['Stepping too short', 'Letting the front knee cave'],
  safety: ['Step back, not forward: it is gentler on the knees.'],
  easierId: 'split_squat', easierText: 'Static split squat.',
  harderId: 'bar_zercher_lunge', harderText: 'Hold the bar in a Zercher position.',
  cue: 'Step back, lower both knees to ninety degrees, drive through the front heel.',
});
add('bar_zercher_lunge', 'Bar Zercher Reverse Lunge', {
  bar: true, muscles: ['Quads', 'Glutes', 'Core'], avoid: ['knee', 'back', 'ankle', 'elbow'],
  technique: ['Hold the bar in the crook of the elbows (towel padding).', 'Step back and lower under control.', 'Drive through the front heel and return.'],
  mistakes: ['Leaning forward', 'Wobbling due to a short stance'],
  safety: ['Only use if reverse lunges are steady. Drop the bar forward-away from your feet if you lose balance.'],
  easierId: 'reverse_lunge', easierText: 'Bodyweight reverse lunge.',
  cue: 'Bar in your elbows, step back, and lower with control.',
});

// ---------- HINGE LADDER ----------
add('bw_hinge', 'Bodyweight Hip Hinge', {
  muscles: ['Hamstrings', 'Glutes', 'Lower back'], avoid: [],
  technique: ['Hands on hips or crossed on chest, soft knees.', 'Push hips straight back with a flat back.', 'Squeeze glutes to stand tall.'],
  mistakes: ['Squatting instead of hinging', 'Rounding the back'],
  safety: ['Keep the spine neutral throughout.'],
  harderId: 'single_leg_rdl', harderText: 'Single-leg Romanian deadlift.',
  cue: 'Push your hips back with a flat back, then squeeze your glutes to stand.',
});
add('single_leg_rdl', 'Single-Leg Romanian Deadlift', {
  muscles: ['Hamstrings', 'Glutes', 'Core'], avoid: ['back', 'ankle'],
  technique: ['Balance on one leg, soft knee.', 'Hinge forward while the other leg extends behind.', 'Return by squeezing the glute. Switch legs after the set.'],
  mistakes: ['Opening the hips to the side', 'Rounding the back'],
  safety: ['Touch a wall with a fingertip for balance if needed.'],
  easierId: 'bw_hinge', easierText: 'Two-leg hip hinge.',
  harderId: 'bar_rdl', harderText: 'Bar Romanian deadlift.',
  cue: 'Balance on one leg, hinge forward, reach back with the other leg.',
});
add('bar_rdl', 'Bar Romanian Deadlift', {
  bar: true, muscles: ['Hamstrings', 'Glutes', 'Lower back'], avoid: ['back'],
  technique: ['Stand holding the bar at hip height, overhand grip, feet hip-width.', 'Slide the bar down the thighs, hips back, until you feel a hamstring stretch.', 'Squeeze glutes to stand tall.'],
  mistakes: ['Bar drifting away from the legs', 'Rounding the back', 'Locking out by leaning backwards'],
  safety: ['Keep a flat back and braced core. Lower the load if form slips.'],
  easierId: 'single_leg_rdl', easierText: 'Single-leg RDL without the bar.',
  harderId: 'bar_deadlift', harderText: 'Full bar deadlift from the floor.',
  cue: 'Bar close to your legs, hips back, flat back. Squeeze your glutes to stand.',
});
add('bar_deadlift', 'Bar Deadlift', {
  bar: true, muscles: ['Hamstrings', 'Glutes', 'Back', 'Grip'], avoid: ['back'],
  technique: ['Bar over mid-foot, hip-width stance, hands just outside the legs.', 'Brace, flat back, push the floor away.', 'Stand tall, then lower under control.'],
  mistakes: ['Jerking the bar off the floor', 'Rounding the lower back'],
  safety: ['Stop the set when the back starts to round. Do not train to failure.'],
  easierId: 'bar_rdl', easierText: 'Romanian deadlift from hip height.',
  cue: 'Brace your core, flat back, push the floor away and stand tall.',
});

// ---------- BRIDGE LADDER ----------
add('glute_bridge', 'Glute Bridge', {
  muscles: ['Glutes', 'Hamstrings'], avoid: [],
  technique: ['Lie on your back, knees bent, feet flat.', 'Drive hips up until the body forms a straight line.', 'Squeeze at the top, lower slowly.'],
  mistakes: ['Overarching the lower back', 'Pushing through the toes'],
  safety: ['Ribs down; the work should be felt in the glutes.'],
  harderId: 'single_leg_bridge', harderText: 'Single-leg bridge.',
  cue: 'Drive your hips up, squeeze your glutes at the top, lower slowly.',
});
add('single_leg_bridge', 'Single-Leg Glute Bridge', {
  muscles: ['Glutes', 'Hamstrings', 'Core'], avoid: [],
  technique: ['Lie on your back, one foot planted, other leg extended.', 'Bridge up keeping hips level.', 'Lower slowly; switch sides after the set.'],
  mistakes: ['Hips rotating', 'Cramping hamstrings from a foot too far'],
  safety: ['Move the foot closer if the hamstring cramps.'],
  easierId: 'glute_bridge', easierText: 'Two-leg bridge.',
  harderId: 'bar_glute_bridge', harderText: 'Bridge with the bar across the hips.',
  cue: 'One leg bridge. Keep your hips level and squeeze at the top.',
});
add('bar_glute_bridge', 'Bar Glute Bridge', {
  bar: true, muscles: ['Glutes', 'Hamstrings'], avoid: ['back'],
  technique: ['Sit, roll the bar over the hip crease (pad with a folded towel).', 'Lie back, feet flat, hold the bar steady with both hands.', 'Bridge up, squeeze, and lower slowly.'],
  mistakes: ['Overarching the back', 'Bar rolling toward the stomach'],
  safety: ['Keep the bar controlled with both hands. Do not use if hip or lower-back pain appears.'],
  easierId: 'single_leg_bridge', easierText: 'Single-leg bridge, no bar.',
  cue: 'Bar across your hips. Drive up, squeeze, lower slowly.',
});

// ---------- PUSH LADDER ----------
add('wall_pushup', 'Wall Push-up', {
  muscles: ['Chest', 'Shoulders', 'Triceps'], avoid: [],
  technique: ['Hands on the wall at chest height, slightly wider than shoulders.', 'Lean in with a straight body.', 'Press away.'],
  mistakes: ['Sagging hips', 'Flaring elbows'],
  safety: ['Stand on a non-slip surface.'],
  harderId: 'knee_pushup', harderText: 'Knee push-up on the floor.',
  cue: 'Hands on the wall, body straight, lower your chest then press away.',
});
add('knee_pushup', 'Knee Push-up', {
  muscles: ['Chest', 'Shoulders', 'Triceps'], avoid: ['wrist', 'shoulder'],
  technique: ['Knees on the floor, straight line from knees to head.', 'Lower the chest to the floor with elbows ~45 degrees.', 'Press back up.'],
  mistakes: ['Hips piking up', 'Half reps'],
  safety: ['Pad the knees on a mat or towel.'],
  easierId: 'wall_pushup', easierText: 'Wall push-up.',
  harderId: 'pushup', harderText: 'Full push-up.',
  cue: 'Knees down, body straight. Lower your chest and press up.',
});
add('pushup', 'Push-up', {
  muscles: ['Chest', 'Shoulders', 'Triceps', 'Core'], avoid: ['wrist', 'shoulder'],
  technique: ['Hands under shoulders, body in a straight plank.', 'Lower with elbows ~45 degrees until the chest nearly touches the floor.', 'Press up without sagging.'],
  mistakes: ['Sagging hips', 'Flared elbows', 'Head dropping forward'],
  safety: ['Stop the set when form breaks down. Use fists if wrists are uncomfortable.'],
  easierId: 'knee_pushup', easierText: 'Knee push-up.',
  harderId: 'tempo_pushup', harderText: '4-second lowering phase.',
  cue: 'Strong plank, lower your chest to the floor, press up.',
});
add('tempo_pushup', 'Tempo Push-up', {
  muscles: ['Chest', 'Shoulders', 'Triceps', 'Core'], avoid: ['wrist', 'shoulder'],
  technique: ['Set up as a push-up.', 'Lower for 4 slow seconds.', 'Press up explosively under control.'],
  mistakes: ['Dropping quickly', 'Hips sagging at the bottom'],
  safety: ['Reduce the tempo if shoulders or wrists complain.'],
  easierId: 'pushup', easierText: 'Normal-speed push-up.',
  harderId: 'archer_pushup', harderText: 'Archer push-up.',
  cue: 'Lower for four slow seconds, then press up strong.',
});
add('archer_pushup', 'Archer Push-up', {
  muscles: ['Chest', 'Shoulders', 'Triceps'], avoid: ['wrist', 'shoulder', 'elbow'],
  technique: ['Wide hand placement.', 'Shift weight over one arm as you lower, other arm stays straight.', 'Press up and alternate sides.'],
  mistakes: ['Twisting the torso', 'Straight arm bending'],
  safety: ['Advanced: only when tempo push-ups feel easy.'],
  easierId: 'tempo_pushup', easierText: 'Tempo push-up.',
  cue: 'Wide hands. Lower over one arm, keep the other straight.',
});

// ---------- TRICEPS LADDER ----------
add('close_knee_pushup', 'Close-Grip Knee Push-up', {
  muscles: ['Triceps', 'Chest'], avoid: ['wrist', 'elbow'],
  technique: ['Knees down, hands just inside shoulder width.', 'Keep elbows tucked along the ribs.', 'Lower and press up.'],
  mistakes: ['Elbows flaring', 'Hips piking'],
  safety: ['Stop if you feel elbow pain.'],
  harderId: 'close_pushup', harderText: 'Close-grip push-up from the toes.',
  cue: 'Hands close, elbows tucked. Lower and press.',
});
add('close_pushup', 'Close-Grip Push-up', {
  muscles: ['Triceps', 'Chest', 'Shoulders'], avoid: ['wrist', 'elbow', 'shoulder'],
  technique: ['Hands just inside shoulder width, body straight.', 'Elbows brush the ribs as you lower.', 'Press up fully.'],
  mistakes: ['Hands too narrow, stressing the wrists', 'Sagging hips'],
  safety: ['Stop if you feel elbow or wrist pain.'],
  easierId: 'close_knee_pushup', easierText: 'From the knees.',
  harderId: 'diamond_pushup', harderText: 'Diamond push-up.',
  cue: 'Hands under your chest, elbows tucked, lower and press.',
});
add('diamond_pushup', 'Diamond Push-up', {
  muscles: ['Triceps', 'Chest'], avoid: ['wrist', 'elbow', 'shoulder'],
  technique: ['Hands together forming a diamond under the chest.', 'Lower with elbows tucked.', 'Press up fully.'],
  mistakes: ['Elbows flaring', 'Partial range'],
  safety: ['Switch to close-grip if wrists or elbows hurt.'],
  easierId: 'close_pushup', easierText: 'Close-grip push-up.',
  cue: 'Hands in a diamond, elbows tucked. Lower and press.',
});

// ---------- VERTICAL PRESS LADDER ----------
add('pike_pushup', 'Pike Push-up', {
  muscles: ['Shoulders', 'Triceps', 'Upper chest'], avoid: ['shoulder', 'wrist', 'neck'],
  technique: ['From a plank, walk the feet in so hips rise into an inverted V.', 'Bend the elbows, lowering the head between the hands.', 'Press back up.'],
  mistakes: ['Hips too low (becomes a push-up)', 'Landing on the head'],
  safety: ['Keep the neck neutral. Lower only to a comfortable range.'],
  harderId: 'bar_overhead_press', harderText: 'Strict bar overhead press.',
  easierText: 'Do it with the hands further forward / hips lower, or use fewer reps.',
  cue: 'Hips high like an upside-down V. Lower your head toward the floor and press.',
});
add('bar_overhead_press', 'Bar Overhead Press', {
  bar: true, muscles: ['Shoulders', 'Triceps', 'Core'], avoid: ['shoulder', 'back', 'neck'],
  technique: ['Bring the bar to the front of your shoulders (deadlift up, then curl to rack position).', 'Brace glutes and core, ribs down.', 'Press straight up, head through at the top. Lower to the shoulders under control.'],
  mistakes: ['Leaning back', 'Flaring the ribs', 'Pressing in front of the head'],
  safety: ['A 30 kg load is heavy overhead for many people. If the bar will not move smoothly for the target reps, swap to pike push-ups.'],
  easierId: 'pike_pushup', easierText: 'Pike push-up.',
  cue: 'Brace tight, press the bar straight overhead, and lower it with control.',
});

// ---------- ROW / PULL LADDER ----------
add('reverse_snow_angel', 'Prone Reverse Snow Angel', {
  muscles: ['Upper back', 'Rear delts'], avoid: [],
  technique: ['Lie face down, arms by your sides, palms down.', 'Lift chest slightly, sweep the arms overhead then back to the hips.', 'Keep the neck neutral.'],
  mistakes: ['Cranking the neck', 'Arching the lower back too far'],
  safety: ['Small lift only; stay comfortable in the lower back.'],
  harderId: 'superman_pull', harderText: 'Superman pull (hold longer).',
  cue: 'Face down. Sweep your arms from overhead to your hips, squeezing your shoulder blades.',
});
add('superman_pull', 'Superman Pull', {
  muscles: ['Lats', 'Upper back', 'Glutes'], avoid: ['back'],
  technique: ['Lie face down, arms extended in front.', 'Lift arms and legs slightly; pull elbows to ribs like a lat pulldown.', 'Extend and repeat.'],
  mistakes: ['Over-arching the lower back', 'Looking up'],
  safety: ['Go gently; stop for any lower-back pinching.'],
  easierId: 'reverse_snow_angel', easierText: 'Reverse snow angel.',
  harderId: 'bar_row', harderText: 'Bent-over bar row.',
  cue: 'Lift and pull your elbows to your ribs, squeeze your shoulder blades.',
});
add('bar_row', 'Bent-Over Bar Row', {
  bar: true, muscles: ['Lats', 'Mid back', 'Biceps'], avoid: ['back', 'shoulder'],
  technique: ['Hip-hinge until the torso is about 45 degrees, bar hanging below the knees.', 'Pull the bar toward the lower ribs, elbows close.', 'Lower slowly. Keep the back flat.'],
  mistakes: ['Jerking with the torso', 'Rounding the back'],
  safety: ['Lighten the load (or swap to superman pulls) if form breaks. Keep the head in line with the spine.'],
  easierId: 'superman_pull', easierText: 'Superman pull.',
  cue: 'Flat back, pull the bar to your ribs, squeeze, then lower it slowly.',
});

// ---------- BICEPS ----------
add('bar_curl', 'Bar Curl', {
  bar: true, muscles: ['Biceps', 'Forearms'], avoid: ['elbow', 'wrist', 'back'],
  technique: ['Stand tall holding the bar underhand, shoulder-width.', 'Curl the bar to the upper chest, elbows pinned.', 'Lower slowly.'],
  mistakes: ['Swinging the torso', 'Elbows drifting forward'],
  safety: ['Use only if you can control the whole range; otherwise skip.'],
  easierText: 'Use slower tempo and fewer reps, or skip this exercise.',
  cue: 'Elbows pinned to your sides. Curl up and lower slowly.',
});

// ---------- CALVES ----------
add('calf_raise', 'Calf Raise', {
  muscles: ['Calves'], avoid: ['ankle'],
  technique: ['Stand tall, feet hip-width.', 'Rise onto the balls of the feet.', 'Lower slowly.'],
  mistakes: ['Bouncing', 'Rolling the ankles outward'],
  safety: ['Hold a wall if needed.'],
  harderId: 'single_calf_raise', harderText: 'Single-leg calf raise.',
  cue: 'Rise onto your toes, pause, and lower slowly.',
});
add('single_calf_raise', 'Single-Leg Calf Raise', {
  muscles: ['Calves'], avoid: ['ankle'],
  technique: ['Stand on one leg, lightly touching a wall.', 'Rise high, pause, lower slowly.', 'Switch legs after the set.'],
  mistakes: ['Bouncing', 'Using the wall to push'],
  safety: ['Stop for Achilles pain.'],
  easierId: 'calf_raise', easierText: 'Two-leg calf raise.',
  cue: 'One leg, rise high, lower slowly. Switch after the set.',
});

// ---------- CORE ----------
add('dead_bug', 'Dead Bug', {
  unit: 'sec', muscles: ['Deep core'], avoid: [],
  technique: ['Lie on your back, arms up, knees at 90 degrees.', 'Lower opposite arm and leg slowly; lower back stays flat on the floor.', 'Alternate sides.'],
  mistakes: ['Lower back arching', 'Moving too fast'],
  safety: ['Reduce range if the back lifts.'],
  harderId: 'plank', harderText: 'Plank.',
  cue: 'Press your lower back into the floor. Lower opposite arm and leg slowly.',
});
add('plank', 'Plank', {
  unit: 'sec', muscles: ['Core', 'Shoulders'], avoid: ['shoulder', 'wrist'],
  technique: ['Forearms on the floor, elbows under shoulders.', 'Body in one line, glutes and abs tight.', 'Breathe steadily.'],
  mistakes: ['Sagging hips', 'Holding breath', 'Hips too high'],
  safety: ['End the set when hips sag.'],
  easierId: 'dead_bug', easierText: 'Plank from the knees, or dead bug.',
  harderId: 'hollow_hold', harderText: 'Hollow body hold.',
  cue: 'Forearms down. Squeeze your glutes and abs and hold a straight line.',
});
add('hollow_hold', 'Hollow Body Hold', {
  unit: 'sec', muscles: ['Core'], avoid: ['back'],
  technique: ['Lie on your back, press the lower back into the floor.', 'Lift shoulders and legs a few inches.', 'Hold with a rounded, tight core.'],
  mistakes: ['Lower back arching off the floor', 'Neck straining'],
  safety: ['Raise legs higher to reduce difficulty.'],
  easierId: 'plank', easierText: 'Bend the knees or lift the legs higher.',
  cue: 'Lower back glued to the floor, lift shoulders and legs, and hold.',
});
add('bird_dog', 'Bird Dog', {
  unit: 'sec', muscles: ['Core', 'Glutes', 'Lower back'], avoid: ['wrist'],
  technique: ['On hands and knees, neutral spine.', 'Extend opposite arm and leg, hips level.', 'Return and alternate.'],
  mistakes: ['Rotating the hips', 'Arching the back'],
  safety: ['Move slowly; stop for wrist pain.'],
  harderId: 'side_plank', harderText: 'Side plank.',
  cue: 'Reach opposite arm and leg long, keep your hips level.',
});
add('side_plank', 'Side Plank', {
  unit: 'sec', muscles: ['Obliques', 'Glutes'], avoid: ['shoulder'],
  technique: ['Lie on your side, elbow under the shoulder.', 'Lift hips into a straight line.', 'Hold, then switch sides.'],
  mistakes: ['Hips dropping', 'Rolling forward'],
  safety: ['Bend the bottom knee to make it easier.'],
  easierId: 'bird_dog', easierText: 'Knees bent.',
  cue: 'Lift your hips in a straight line. Hold, then switch sides.',
});

// ---------- CONDITIONING ----------
add('jumping_jack', 'Jumping Jacks', {
  unit: 'sec', muscles: ['Full body'], avoid: ['knee', 'ankle'],
  technique: ['Jump feet wide while raising arms overhead.', 'Land softly on the balls of the feet.', 'Return and repeat rhythmically.'],
  mistakes: ['Landing stiff-legged'], safety: ['Swap for marching if joints are sore.'],
  easierId: 'march_in_place', easierText: 'Step jacks (no jump).',
  harderId: 'mountain_climber', harderText: 'Mountain climbers.',
  cue: 'Jump wide, arms overhead, land softly.',
});
add('mountain_climber', 'Mountain Climbers', {
  unit: 'sec', muscles: ['Core', 'Shoulders', 'Legs'], avoid: ['wrist', 'shoulder'],
  technique: ['High plank, hands under shoulders.', 'Drive knees alternately to the chest.', 'Keep hips low and steady.'],
  mistakes: ['Hips bouncing high', 'Hands too far forward'],
  safety: ['Slow down to keep form.'],
  easierId: 'jumping_jack', easierText: 'Slow the pace.',
  cue: 'High plank. Drive your knees to your chest, quick and controlled.',
});

// ---------- COOL-DOWN STRETCHES ----------
const stretch = (id, name, muscles, tech, cue, avoid = []) =>
  add(id, name, {
    type: 'cooldown', unit: 'sec', muscles, technique: tech,
    mistakes: ['Bouncing', 'Holding the breath'],
    safety: ['Stretch to mild tension, never pain.'], avoid, cue,
  });
stretch('quad_stretch', 'Standing Quad Stretch', ['Quads'],
  ['Hold a wall, pull one heel toward the glute.', 'Keep knees together, hips tucked.', 'Switch sides halfway.'],
  'Pull your heel to your glute, knees together. Switch sides halfway.', ['knee']);
stretch('hamstring_stretch', 'Hamstring Stretch', ['Hamstrings'],
  ['Heel forward, toes up, hinge from the hips.', 'Flat back, reach toward the toes.', 'Switch sides halfway.'],
  'Heel forward, hinge at the hips with a flat back. Switch sides halfway.');
stretch('hip_flexor_stretch', 'Half-Kneeling Hip Flexor Stretch', ['Hip flexors', 'Quads'],
  ['Kneel on one knee on a soft surface.', 'Tuck the pelvis and shift forward gently.', 'Switch sides halfway.'],
  'Tuck your pelvis and shift forward until you feel the front of the hip. Switch halfway.', ['knee']);
stretch('chest_opener', 'Clasped-Hands Chest Opener', ['Chest', 'Shoulders'],
  ['Clasp hands behind your back.', 'Straighten the arms and lift slightly.', 'Open the chest, breathe.'],
  'Clasp your hands behind you, open your chest, and breathe.', ['shoulder']);
stretch('cross_body_stretch', 'Cross-Body Shoulder Stretch', ['Rear delts', 'Upper back'],
  ['Bring one arm across the chest.', 'Hold it with the other arm.', 'Switch sides halfway.'],
  'Bring one arm across your chest and hold it gently. Switch halfway.');
stretch('triceps_stretch', 'Overhead Triceps Stretch', ['Triceps'],
  ['Raise one arm, bend the elbow, hand behind the head.', 'Gently press the elbow with the other hand.', 'Switch sides halfway.'],
  'Hand behind your head, elbow up. Gently press the elbow. Switch halfway.', ['shoulder']);
stretch('childs_pose', "Child's Pose", ['Lower back', 'Lats', 'Hips'],
  ['Sit back onto the heels, arms reaching forward.', 'Relax the forehead down.', 'Breathe into the back.'],
  'Sit back on your heels, reach forward, and breathe slowly.', ['knee']);
stretch('calf_stretch', 'Wall Calf Stretch', ['Calves'],
  ['Hands on a wall, one leg back, heel down.', 'Lean in until the calf stretches.', 'Switch sides halfway.'],
  'Back heel down, lean into the wall. Switch halfway.', ['ankle']);

export const EXERCISES = E;
export const getExercise = (id) => E[id];

// Ladders (easy -> hard). The planner moves a user along a ladder as they adapt.
export const LADDERS = {
  squat: ['chair_squat', 'bw_squat', 'bw_pause_squat', 'bar_zercher_squat'],
  lunge: ['split_squat', 'reverse_lunge', 'bar_zercher_lunge'],
  hinge: ['bw_hinge', 'single_leg_rdl', 'bar_rdl', 'bar_deadlift'],
  bridge: ['glute_bridge', 'single_leg_bridge', 'bar_glute_bridge'],
  push: ['wall_pushup', 'knee_pushup', 'pushup', 'tempo_pushup', 'archer_pushup'],
  tri: ['close_knee_pushup', 'close_pushup', 'diamond_pushup'],
  vpress: ['pike_pushup', 'bar_overhead_press'],
  row: ['reverse_snow_angel', 'superman_pull', 'bar_row'],
  curl: ['bar_curl'],
  calf: ['calf_raise', 'single_calf_raise'],
  core1: ['dead_bug', 'plank', 'hollow_hold'],
  core2: ['bird_dog', 'side_plank'],
  cardio: ['march_in_place', 'jumping_jack', 'mountain_climber'],
};

// which bar-strength key gates each bar exercise
export const BAR_GATE = {
  bar_zercher_squat: 'squat', bar_zercher_lunge: 'squat',
  bar_rdl: 'hinge', bar_deadlift: 'hinge', bar_glute_bridge: 'hinge',
  bar_overhead_press: 'press', bar_row: 'row', bar_curl: 'curl',
};

export const WARMUPS = {
  upper: ['arm_circles', 'cat_cow', 'inchworm', 'march_in_place'],
  lower: ['march_in_place', 'hip_circles', 'leg_swings', 'cat_cow'],
  full: ['march_in_place', 'arm_circles', 'hip_circles', 'inchworm'],
  recovery: ['cat_cow', 'hip_circles', 'arm_circles', 'leg_swings'],
};
export const COOLDOWNS = {
  upper: ['chest_opener', 'cross_body_stretch', 'triceps_stretch', 'childs_pose'],
  lower: ['quad_stretch', 'hamstring_stretch', 'hip_flexor_stretch', 'calf_stretch'],
  full: ['quad_stretch', 'hamstring_stretch', 'chest_opener', 'childs_pose'],
  recovery: ['childs_pose', 'hip_flexor_stretch', 'hamstring_stretch', 'cross_body_stretch'],
};
