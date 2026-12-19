// Guarda la app en el celular para que funcione sin internet.
const CACHE = 'alexgym-v9';
const ASSETS = ['./', 'index.html', 'style.css', 'app.js', 'editor.js', 'dashboard.js', 'free.js', 'data.js', 'manifest.json', 'icon-192.png', 'icon-512.png', 'img/Band_Assisted_Pull-Up-0.jpg', 'img/Band_Assisted_Pull-Up-1.jpg', 'img/Band_Hip_Adductions-0.jpg', 'img/Band_Hip_Adductions-1.jpg', 'img/Bent_Over_Barbell_Row-0.jpg', 'img/Bent_Over_Barbell_Row-1.jpg', 'img/Bicycling_Stationary-0.jpg', 'img/Bicycling_Stationary-1.jpg', 'img/Bodyweight_Walking_Lunge-0.jpg', 'img/Bodyweight_Walking_Lunge-1.jpg', 'img/Cable_Chest_Press-0.jpg', 'img/Cable_Chest_Press-1.jpg', 'img/Crunches-0.jpg', 'img/Crunches-1.jpg', 'img/Dead_Bug-0.jpg', 'img/Dead_Bug-1.jpg', 'img/Dumbbell_One-Arm_Triceps_Extension-0.jpg', 'img/Dumbbell_One-Arm_Triceps_Extension-1.jpg', 'img/Dumbbell_Rear_Lunge-0.jpg', 'img/Dumbbell_Rear_Lunge-1.jpg', 'img/Dumbbell_Squat_To_A_Bench-0.jpg', 'img/Dumbbell_Squat_To_A_Bench-1.jpg', 'img/Face_Pull-0.jpg', 'img/Face_Pull-1.jpg', 'img/Farmers_Walk-0.jpg', 'img/Farmers_Walk-1.jpg', 'img/Fast_Skipping-0.jpg', 'img/Fast_Skipping-1.jpg', 'img/Flat_Bench_Lying_Leg_Raise-0.jpg', 'img/Flat_Bench_Lying_Leg_Raise-1.jpg', 'img/Freehand_Jump_Squat-0.jpg', 'img/Freehand_Jump_Squat-1.jpg', 'img/Frog_Hops-0.jpg', 'img/Frog_Hops-1.jpg', 'img/Front_Box_Jump-0.jpg', 'img/Front_Box_Jump-1.jpg', 'img/Hammer_Curls-0.jpg', 'img/Hammer_Curls-1.jpg', 'img/Hanging_Leg_Raise-0.jpg', 'img/Hanging_Leg_Raise-1.jpg', 'img/Hyperextensions_Back_Extensions-0.jpg', 'img/Hyperextensions_Back_Extensions-1.jpg', 'img/Incline_Dumbbell_Press-0.jpg', 'img/Incline_Dumbbell_Press-1.jpg', 'img/Kettlebell_Thruster-0.jpg', 'img/Kettlebell_Thruster-1.jpg', 'img/Knee_Tuck_Jump-0.jpg', 'img/Knee_Tuck_Jump-1.jpg', 'img/Lateral_Box_Jump-0.jpg', 'img/Lateral_Box_Jump-1.jpg', 'img/Leg_Press-0.jpg', 'img/Leg_Press-1.jpg', 'img/Linear_Depth_Jump-0.jpg', 'img/Linear_Depth_Jump-1.jpg', 'img/Medicine_Ball_Full_Twist-0.jpg', 'img/Medicine_Ball_Full_Twist-1.jpg', 'img/Pallof_Press-0.jpg', 'img/Pallof_Press-1.jpg', 'img/Pallof_Press_With_Rotation-0.jpg', 'img/Pallof_Press_With_Rotation-1.jpg', 'img/Plank-0.jpg', 'img/Plank-1.jpg', 'img/Push_Up_to_Side_Plank-0.jpg', 'img/Push_Up_to_Side_Plank-1.jpg', 'img/Reverse_Flyes-0.jpg', 'img/Reverse_Flyes-1.jpg', 'img/Romanian_Deadlift-0.jpg', 'img/Romanian_Deadlift-1.jpg', 'img/Rope_Jumping-0.jpg', 'img/Rope_Jumping-1.jpg', 'img/Running_Treadmill-0.jpg', 'img/Running_Treadmill-1.jpg', 'img/Russian_Twist-0.jpg', 'img/Russian_Twist-1.jpg', 'img/Seated_Cable_Rows-0.jpg', 'img/Seated_Cable_Rows-1.jpg', 'img/Seated_Calf_Raise-0.jpg', 'img/Seated_Calf_Raise-1.jpg', 'img/Seated_Dumbbell_Press-0.jpg', 'img/Seated_Dumbbell_Press-1.jpg', 'img/Seated_Side_Lateral_Raise-0.jpg', 'img/Seated_Side_Lateral_Raise-1.jpg', 'img/Side_Lateral_Raise-0.jpg', 'img/Side_Lateral_Raise-1.jpg', 'img/Smith_Machine_Squat-0.jpg', 'img/Smith_Machine_Squat-1.jpg', 'img/Standing_Biceps_Cable_Curl-0.jpg', 'img/Standing_Biceps_Cable_Curl-1.jpg', 'img/Standing_Calf_Raises-0.jpg', 'img/Standing_Calf_Raises-1.jpg', 'img/Standing_Dumbbell_Calf_Raise-0.jpg', 'img/Standing_Dumbbell_Calf_Raise-1.jpg', 'img/Standing_Military_Press-0.jpg', 'img/Standing_Military_Press-1.jpg', 'img/Thigh_Abductor-0.jpg', 'img/Thigh_Abductor-1.jpg', 'img/Thigh_Adductor-0.jpg', 'img/Thigh_Adductor-1.jpg', 'img/Triceps_Pushdown-0.jpg', 'img/Triceps_Pushdown-1.jpg', 'img/Wide-Grip_Lat_Pulldown-0.jpg', 'img/Wide-Grip_Lat_Pulldown-1.jpg'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Archivos de la app: primero internet (para recibir versiones nuevas), si no hay señal usa la copia guardada.
// Imágenes: primero la copia guardada.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.pathname.includes('/img/')) {
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
    return;
  }
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok && url.origin === location.origin) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
