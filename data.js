// Rutina de 4 semanas del coach, convertida a datos.
// Catálogo de ejercicios: nombre, grupo muscular, si lleva peso, nota técnica por defecto e imagen.
// Las imágenes vienen de free-exercise-db (dominio público) y se guardan dentro de la app.
const EXERCISES = {
  giro:        { n: 'Giro ruso con mancuerna', g: 'Core', w: true, img: 'Russian_Twist' },
  giroMed:     { n: 'Giro ruso con azote de medball', g: 'Core', w: true, img: 'Medicine_Ball_Full_Twist' },
  pallofRot:   { n: 'Media rotación de Pallof', g: 'Core', w: true, img: 'Pallof_Press_With_Rotation' },
  pallofHold:  { n: 'Sostenida de Pallof', g: 'Core', w: true, img: 'Pallof_Press' },
  pallofPress: { n: 'Press Pallof', g: 'Core', w: true, img: 'Pallof_Press' },
  planchaAlta: { n: 'Plancha alta', g: 'Core', w: false, img: 'Push_Up_to_Side_Plank' },
  planchaBaja: { n: 'Plancha baja', g: 'Core', w: false, img: 'Plank' },
  elevPies:    { n: 'Elevación de pies acostado', g: 'Core', w: false, img: 'Flat_Bench_Lying_Leg_Raise' },
  elevPiesFon: { n: 'Elevación de pies en fondera', g: 'Core', w: false, img: 'Hanging_Leg_Raise' },
  crunch:      { n: 'Crunch abdominal', g: 'Core', w: false, img: 'Crunches' },
  deadBug:     { n: 'Dead bug con mancuerna', g: 'Core', w: true, img: 'Dead_Bug' },
  depth:       { n: 'Depth drop', g: 'Pliometría', w: false, img: 'Linear_Depth_Jump' },
  jalon:       { n: 'Jalón al pecho con cable', g: 'Espalda', w: true, img: 'Wide-Grip_Lat_Pulldown',
                 note: 'Arquear ligeramente la espalda hacia atrás, agarre por fuera del hombro.' },
  remoCable:   { n: 'Remo con cable agarre supino', g: 'Espalda', w: true, img: 'Seated_Cable_Rows',
                 note: 'Columna neutra, iniciar con codos pegados al cuerpo.' },
  remoBarra:   { n: 'Remo con barra desde punto muerto', g: 'Espalda', w: true, img: 'Bent_Over_Barbell_Row',
                 note: 'Columna neutra, llevar la barra a las costillas.' },
  dominadas:   { n: 'Dominadas asistidas en máquina', g: 'Espalda', w: true, img: 'Band_Assisted_Pull-Up',
                 wLabel: 'asistencia' },
  hiper:       { n: 'Hiperextensión espalda baja', g: 'Espalda', w: true, img: 'Hyperextensions_Back_Extensions' },
  facePull:    { n: 'Face pull', g: 'Hombro', w: true, img: 'Face_Pull',
                 note: 'Retracción escapular, contraer 2 seg.' },
  pressInc:    { n: 'Press inclinado con mancuernas', g: 'Pecho', w: true, img: 'Incline_Dumbbell_Press' },
  pressPecho:  { n: 'Press de pecho con cable', g: 'Pecho', w: true, img: 'Cable_Chest_Press' },
  pressSent:   { n: 'Press sentado con mancuernas', g: 'Hombro', w: true, img: 'Seated_Dumbbell_Press' },
  militar:     { n: 'Press militar', g: 'Hombro', w: true, img: 'Standing_Military_Press',
                 note: 'Activar core, columna neutra.' },
  latSent:     { n: 'Elevación lateral de mancuernas sentado', g: 'Hombro', w: true, img: 'Seated_Side_Lateral_Raise',
                 note: 'Peso ligero.' },
  lateral:     { n: 'Elevación lateral con mancuernas', g: 'Hombro', w: true, img: 'Side_Lateral_Raise' },
  apertInv:    { n: 'Aperturas inversas con mancuernas', g: 'Hombro', w: true, img: 'Reverse_Flyes' },
  curlCable:   { n: 'Curl de bíceps con cable', g: 'Bíceps', w: true, img: 'Standing_Biceps_Cable_Curl' },
  martillo:    { n: 'Curl tipo martillo', g: 'Bíceps', w: true, img: 'Hammer_Curls' },
  tricCable:   { n: 'Extensión de tríceps con cable', g: 'Tríceps', w: true, img: 'Triceps_Pushdown' },
  tricOver:    { n: 'Extensión de tríceps con mancuerna por encima de la cabeza', g: 'Tríceps', w: true,
                 img: 'Dumbbell_One-Arm_Triceps_Extension' },
  sentSmith:   { n: 'Sentadilla con Smith', g: 'Pierna', w: true, img: 'Smith_Machine_Squat' },
  sentBanco:   { n: 'Sentadillas a banco con mancuernas', g: 'Pierna', w: true, img: 'Dumbbell_Squat_To_A_Bench' },
  prensaUni:   { n: 'Press unilateral para piernas a 90° en máquina', g: 'Pierna', w: true, img: 'Leg_Press',
                 note: 'Rango de movimiento amplio.' },
  thruster:    { n: 'Thruster con mancuernas', g: 'Pierna', w: true, img: 'Kettlebell_Thruster' },
  pmSmith:     { n: 'Peso muerto en Smith', g: 'Pierna', w: true, img: 'Romanian_Deadlift',
                 note: 'Peso ligero, retracción escapular, columna neutra, activar core.' },
  desplAtras:  { n: 'Desplantes alternando hacia atrás con soporte', g: 'Pierna', w: true, img: 'Dumbbell_Rear_Lunge',
                 note: 'Columna neutra, pies a la altura de los hombros, enfoque en cuádriceps.' },
  desplDesac:  { n: 'Desplante de desaceleración', g: 'Pliometría', w: false, img: 'Bodyweight_Walking_Lunge',
                 note: 'Reactivo al caer.' },
  desplSalto:  { n: 'Desplante con salto', g: 'Pliometría', w: false, img: 'Bodyweight_Walking_Lunge',
                 note: 'Movimiento rápido de pies, máxima altura.' },
  tke:         { n: 'TKE con liga', g: 'Pierna', w: false, img: 'Band_Hip_Adductions',
                 note: 'Liga a la altura de la rodilla.' },
  aduccion:    { n: 'Aducción en máquina', g: 'Pierna', w: true, img: 'Thigh_Adductor' },
  abduccion:   { n: 'Abducción en máquina', g: 'Pierna', w: true, img: 'Thigh_Abductor' },
  costurera:   { n: 'Costurera en máquina', g: 'Pantorrilla', w: true, img: 'Seated_Calf_Raise' },
  talonIso:    { n: 'Elevación de talones ISO en flexión de rodilla', g: 'Pantorrilla', w: false, img: 'Standing_Calf_Raises',
                 note: 'Sostenerte de una superficie, elevación alta.' },
  talonIsoUni: { n: 'Elevación unilateral de talones ISO en flexión de rodilla', g: 'Pantorrilla', w: false,
                 img: 'Standing_Calf_Raises', note: 'Sostenerte de una superficie, elevación alta.' },
  talonDespl:  { n: 'Elevación de talones unilateral en desplante ISO', g: 'Pantorrilla', w: false,
                 img: 'Standing_Dumbbell_Calf_Raise', note: 'Sostenerte de una superficie, activar core.' },
  pogos:       { n: 'Saltos en puntas (pogos)', g: 'Pliometría', w: false, img: 'Fast_Skipping',
                 note: 'Evitar que los talones caigan al piso, mínima flexión de rodilla.' },
  saltoDisco:  { n: 'Saltos a disco', g: 'Pliometría', w: false, img: 'Front_Box_Jump',
                 note: 'Contacto rápido con el disco, trabajo en puntas.' },
  saltoDiscoL: { n: 'Saltos a disco laterales', g: 'Pliometría', w: false, img: 'Lateral_Box_Jump' },
  cuerda:      { n: 'Saltos a la cuerda', g: 'Pliometría', w: false, img: 'Rope_Jumping' },
  saltoMax:    { n: 'Saltos máximos', g: 'Pliometría', w: false, img: 'Freehand_Jump_Squat',
                 note: 'Manos en la cadera, descansa 60-90 seg antes de cada salto.' },
  saltoDist:   { n: 'Saltos de distancia', g: 'Pliometría', w: false, img: 'Frog_Hops',
                 note: 'Máxima distancia posible, saltos seguidos, descansar 60-90 seg entre series.' },
  saltoRecog:  { n: 'Saltos recogiendo pies', g: 'Pliometría', w: false, img: 'Knee_Tuck_Jump',
                 note: 'Máxima altura posible, saltos seguidos, descansar 60-90 seg entre series.' },
  granjero:    { n: 'Cargada de granjero', g: 'Agarre', w: true, img: 'Farmers_Walk' },
  bici:        { n: 'Bicicleta estática o elíptica zona 2', g: 'Cardio', w: false, img: 'Bicycling_Stationary' },
  carrera:     { n: 'Carrera zona 2', g: 'Cardio', w: false, img: 'Running_Treadmill' },
};

// Formato de cada línea: "id SERIESxOBJETIVO[s|m|min] [L] [{nota}]"
//   s = segundos, m = metros, min = minutos, L = por lado.
//   "+" agrupa ejercicios del mismo bloque (se hacen juntos), "|" separa bloques.
const PHASES = {
  1: 'Adaptación anatómica · 60-65%',
  2: 'Adaptación avanzada · 65% · aumentar volumen',
  3: 'Hipertrofia inicial · 65-70% · aumentar volumen y cargas',
  4: 'Hipertrofia · 70-75% · mayor carga',
};
const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

const ROUTINE_TEXT = {
  1: {
    Lunes: 'giro 3x20s + pallofRot 3x6 L | jalon 2x6-8 | remoCable 3x6-8 | pressInc 3x6 | pressSent 3x6 | curlCable 2x6-8 | tricCable 2x8',
    Martes: 'pallofHold 3x20s L + planchaAlta 3x25s | hiper 2x8 | sentSmith 3x8 | prensaUni 2x6 L | thruster 2x8 {Peso ligero, respira 2 seg antes de cada rep.} | aduccion 2x10 | costurera 2x10',
    'Miércoles': 'depth 3x4 {Poca distancia, activar core y tensar el cuerpo al caer.} | talonIso 3x20s | talonDespl 3x10s L | saltoMax 3x1 | bici 1x30min',
    Jueves: 'elevPies 3x10 + crunch 3x8 | pressPecho 2x6-8 | militar 2x6-8 | remoBarra 3x6 | dominadas 3x6 | latSent 2x8-10 | facePull 2x8-10',
    Viernes: 'depth 3x4 {Poca distancia, activar core y tensar el cuerpo al caer.} | pogos 2x20 + saltoDisco 2x8 + cuerda 1x1min | sentBanco 3x8 | pmSmith 3x6-8 | desplAtras 3x6 L | abduccion 2x10 | granjero 2x10m',
    'Sábado': 'depth 3x4 {Poca distancia, activar core y tensar el cuerpo al caer.} | desplDesac 3x3 L | pogos 3x20 | martillo 3x6-8 + tricOver 3x6 | lateral 3x6-8 + apertInv 3x6-8 | carrera 1x20min',
  },
  2: {
    Lunes: 'giro 3x30s + pallofRot 3x8 L | jalon 3x8 | remoCable 3x8 | pressInc 3x8 | pressSent 3x8 | curlCable 3x6 | tricCable 3x6',
    Martes: 'pallofHold 3x30s L + planchaBaja 3x30s | hiper 3x8 | sentSmith 3x8 | prensaUni 3x8 L | thruster 3x8 {Peso ligero, respira 2 seg antes de cada rep.} | aduccion 3x10 | costurera 3x10',
    'Miércoles': 'depth 3x4 {Poca distancia, activar core y tensar el cuerpo al caer.} | talonIso 3x20s | talonDespl 3x20s L | saltoMax 3x1 | bici 1x30min',
    Jueves: 'elevPies 3x10 + crunch 3x10 | pressPecho 3x8 | militar 3x8 | remoBarra 3x8 | dominadas 3x6 | latSent 3x8 | facePull 3x8',
    Viernes: 'depth 3x4 {Poca distancia, activar core y tensar el cuerpo al caer.} | pogos 2x20 + saltoDisco 2x10 + cuerda 1x1min | sentBanco 3x8 | pmSmith 3x8 | desplAtras 3x8 L | abduccion 3x10 | granjero 2x12m',
    'Sábado': 'depth 3x4 {Poca distancia, activar core y tensar el cuerpo al caer.} | desplDesac 3x4 L | pogos 3x20 | martillo 3x8 + tricOver 3x8 | lateral 3x8-10 + apertInv 3x8-10 | carrera 1x20min',
  },
  3: {
    Lunes: 'giroMed 3x30s + pallofRot 3x8 L | jalon 3x10 | remoCable 3x8 | pressInc 3x10 | pressSent 3x8 | curlCable 3x8 | tricCable 3x8',
    Martes: 'pallofPress 3x30s L + planchaBaja 3x30s | hiper 3x10 | sentSmith 3x10 | prensaUni 3x8 L | thruster 3x8 {Peso moderado, respira 2 seg antes de cada rep.} | aduccion 3x12 | costurera 3x12',
    'Miércoles': 'depth 3x5 {Aumentar distancia, activar core y tensar el cuerpo al caer.} | talonIsoUni 3x20s L | tke 3x10 L | saltoDist 3x3 | bici 1x40min',
    Jueves: 'elevPiesFon 3x8 + deadBug 3x10 L | pressPecho 3x10 | militar 3x8 | remoBarra 3x10 | dominadas 3x8 | latSent 3x10 | facePull 3x10',
    Viernes: 'depth 3x4 {Aumentar distancia, activar core y tensar el cuerpo al caer.} | pogos 2x20 + saltoDisco 2x10 + saltoDiscoL 2x8 L | sentBanco 3x10 | pmSmith 3x10 | desplAtras 3x8 L | abduccion 3x12 | granjero 3x10m',
    'Sábado': 'depth 3x4 {Aumentar distancia, activar core y tensar el cuerpo al caer.} | desplSalto 3x6 L | pogos 3x20 | martillo 3x10 + tricOver 3x10 | lateral 3x12 + apertInv 3x10-12 | carrera 1x30min',
  },
  4: {
    Lunes: 'giroMed 3x30s + pallofRot 3x10 L | jalon 3x10 | remoCable 3x8 | pressInc 3x10 | pressSent 3x8 | curlCable 3x6 | tricCable 3x6',
    Martes: 'pallofPress 3x30s L + planchaBaja 3x40s | hiper 3x10 | sentSmith 3x10 | prensaUni 3x8 L | thruster 3x8 {Peso moderado, respira 2 seg antes de cada rep.} | aduccion 3x15 | costurera 3x10',
    'Miércoles': 'depth 3x6 {Aumentar distancia, activar core y tensar el cuerpo al caer.} | talonIsoUni 3x20s L | tke 3x10 L | saltoRecog 3x4 | bici 1x45min',
    Jueves: 'elevPiesFon 3x10 + deadBug 3x10 L | pressPecho 3x10 | militar 3x8 | remoBarra 3x10 | dominadas 3x8 | latSent 3x12 | facePull 3x12',
    Viernes: 'depth 3x3 {Aumentar distancia, activar core y tensar el cuerpo al caer.} | pogos 2x20 + saltoDisco 2x10 + saltoDiscoL 2x8 L | sentBanco 3x10 | pmSmith 3x10 | desplAtras 3x8 L | abduccion 3x15 | granjero 3x12m',
    'Sábado': 'depth 3x3 {Aumentar distancia, activar core y tensar el cuerpo al caer.} | desplSalto 3x6 L | pogos 2x20 | martillo 3x10 + tricOver 3x10 | lateral 3x12 + apertInv 3x10-12 | carrera 1x40min',
  },
};

const GENERAL_NOTES = [
  'Objetivos: ganancia muscular y trabajo de fuerza.',
  'Aeróbico: intensidad moderada, 65-80% de la FC máxima.',
  'Fuerza: cargas moderadas a pesadas, cerca del fallo muscular.',
  'Descanso entre series: 1-3 min en principales, 60-90 seg en accesorios.',
  'Descanso entre ejercicios: 2-3 min.',
];

// Convierte el texto de arriba en la rutina inicial (editable después desde la app).
function parseItem(str) {
  const m = str.trim().match(/^(\w+)\s+(\d+)x(\d+)(?:-(\d+))?(s|min|m)?(\s+L)?(?:\s*\{(.+)\})?$/);
  if (!m) throw new Error('No entiendo: ' + str);
  const [, id, sets, lo, hi, unit, side, note] = m;
  if (!EXERCISES[id]) throw new Error('Ejercicio desconocido: ' + id);
  return {
    ex: id, sets: +sets, min: +lo, max: hi ? +hi : +lo,
    unit: unit === 's' ? 'seg' : unit === 'm' ? 'm' : unit === 'min' ? 'min' : 'reps',
    perSide: !!side, note: note || '', join: false,
  };
}
function defaultRoutine() {
  const weeks = {};
  for (const w of Object.keys(ROUTINE_TEXT)) {
    weeks[w] = {};
    for (const d of Object.keys(ROUTINE_TEXT[w])) {
      weeks[w][d] = [];
      ROUTINE_TEXT[w][d].split('|').forEach(b => b.split('+').forEach((t, k) => {
        const it = parseItem(t); it.join = k > 0; weeks[w][d].push(it);
      }));
    }
  }
  return { id: 'coach-4s', name: 'Rutina del coach · 4 semanas', phases: { ...PHASES }, weeks };
}
const ALL_DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const UNITS = { reps: 'repeticiones', seg: 'segundos', m: 'metros', min: 'minutos' };
const GROUPS = ['Core', 'Pecho', 'Espalda', 'Hombro', 'Bíceps', 'Tríceps', 'Pierna', 'Pantorrilla', 'Pliometría', 'Agarre', 'Cardio', 'Otro'];

function targetLabel(it) {
  const n = Array.isArray(it.sets) ? it.nSets : it.sets;
  const r = it.min === it.max ? `${it.min}` : `${it.min}-${it.max}`;
  const u = it.unit === 'reps' ? '' : ' ' + it.unit;
  return `${n}×${r}${u}${it.perSide ? ' (x lado)' : ''}`;
}
