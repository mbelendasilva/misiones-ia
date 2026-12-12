exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const token = process.env.GITHUB_TOKEN; // Lee el token que guardaste en Netlify
  if (!token) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Falta el token en Netlify' }) };
  }

  try {
    const respuesta = await fetch('https://api.github.com/repos/mbelendasilva/misiones-ia/actions/workflows/mision-semanal.yml/dispatches', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/vnd.github.v3+json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ ref: 'main' })
    });

    if (!respuesta.ok) {
      const errorData = await respuesta.text();
      return { statusCode: respuesta.status, body: JSON.stringify({ error: 'GitHub rechazó la petición', detalle: errorData }) };
    }

    return { statusCode: 200, body: JSON.stringify({ mensaje: '¡Orden enviada a GitHub!' }) };
  } catch (error) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Error interno de Netlify', detalle: error.message }) };
  }
};