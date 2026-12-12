import 'dotenv/config';
import fs from 'fs';
import path from 'path';

// 1. Leer la API Key
const API_KEY = process.env.GEMINI_API_KEY;
if (!API_KEY) {
  console.error('❌ ERROR: Falta la API Key. Asegurate de configurarla.');
  process.exit(1);
}

// 1.5. Leer historial para no repetir
const dataPathHistorial = './data/misiones.json';
let historialTexto = "No hay misiones previas.";
if (fs.existsSync(dataPathHistorial)) {
  const misionesPrevias = JSON.parse(fs.readFileSync(dataPathHistorial, 'utf-8'));
  // Agarra las últimas 3 misiones y anota su título y disciplinas
  historialTexto = misionesPrevias.slice(-3).map(m => 
    `- ${m.titulo} (Disciplinas: ${m.disciplinas})`
  ).join('\n');
} // <--- ACÁ CIERRA EL IF

// ACÁ EMPIEZA EL PROMPT (Ojo con las comillas invertidas `)
const prompt = `Diseña la misión creativa semanal para mi sketchbook físico. 

Historial de misiones recientes (¡Evitá repetir estos temas y estructuras!):
${historialTexto}

Sigue estas reglas estrictas:
1. Arranca con un saludo copado de "Viernes de misión creativa".
2. Varía las disciplinas (fotografía, diseño editorial, tipografía, etc.). No repitas la misma estructura todas las semanas.
3. El objetivo debe ser claro y el paso a paso accionable (Paso 1, Paso 2, etc.). Evitá decir "sé creativa"; explicá CÓMO hacerlo.
4. Incluye una restricción creativa clara.
5. Explica cómo integrar el resultado físicamente al sketchbook.
6. Agrega una versión breve (de 15-20 min) y una ampliación opcional.
7. Incluye una sección llamada "Una persona la hizo así", con un ejemplo ficticio detallado (como si fuera una alumna llamada Clara, Mateo, etc.) paso a paso.

IMPORTANTE: Devuelve la respuesta ÚNICAMENTE en formato JSON válido, sin texto extra antes ni después, con la siguiente estructura exacta:

{
  "saludo": "Viernes de misión creativa... (texto entusiasta)",
  "titulo": "Número y título de la misión (ej: Misión 007 — Cartografía...)",
  "disciplinas": "FOTOGRAFÍA · COMPOSICIÓN · DISEÑO EDITORIAL",
  "objetivo": "Texto explicando qué se explorará y qué resultado se espera.",
  "materiales": "Lista de materiales sugeridos.",
  "consigna": "El paso a paso detallado y numerado (Paso 1, Paso 2, etc.).",
  "restriccion": "La regla creativa que enfoca el ejercicio.",
  "integracion": "Cómo integrarlo al sketchbook físicamente.",
  "version_breve": "La versión de 15-20 minutos.",
  "ampliacion": "La propuesta opcional para profundizar.",
  "ejemplo_persona": "La sección 'Una persona la hizo así', con el ejemplo ficticio detallado.",
  "despedida": "Una frase final inspiradora."
}`;

// 3. Llamar a Gemini
const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${API_KEY}`;

console.log('🤖 Pensando la misión... (esto tarda unos segundos)');

const response = await fetch(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.95,
      responseMimeType: 'application/json',
    },
  }),
});

const data = await response.json();

// --- VERIFICACIÓN DE SEGURIDAD ---
// Si la API no devolvió candidatos, mostramos qué pasó
if (!data.candidates || data.candidates.length === 0) {
  console.error('❌ La API no devolvió ninguna misión. Posibles causas:');
  console.error('   1. Superaste el límite de velocidad (esperá 1 minuto y reintentá).');
  console.error('   2. El filtro de seguridad bloqueó la respuesta.');
  console.error('   Respuesta cruda de Google:', JSON.stringify(data, null, 2));
  process.exit(1); // Detenemos el programa limpiamente
}

// Si todo está bien, seguimos
const texto = data.candidates[0].content.parts[0].text;
const mision = JSON.parse(texto);

// 4. Guardar la misión
const dataDir = path.join(process.cwd(), 'data');
const dataPath = path.join(dataDir, 'misiones.json');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir);
}

let misiones = [];
if (fs.existsSync(dataPath)) {
  misiones = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
}

// Calculamos el número real (01, 02, 03...)
const numeroReal = misiones.length + 1;
const numeroFormateado = numeroReal.toString().padStart(2, '0'); // Esto le agrega el 0 adelante

// Pisamos el número que inventó la IA con el nuestro
mision.numero = numeroReal;

// Y reemplazamos el número en el título por el nuestro
mision.titulo = mision.titulo.replace(/Misión \d+/, `Misión ${numeroFormateado}`);
mision.fecha = new Date().toISOString();
misiones.push(mision);

fs.writeFileSync(dataPath, JSON.stringify(misiones, null, 2));

console.log(`✅ ¡Misión #${mision.numero} generada con éxito!`);
console.log(`📁 Guardada en data/misiones.json`);