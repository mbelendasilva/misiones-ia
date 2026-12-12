// netlify/functions/generar.js
exports.handler = async (event, context) => {
  // Solo permitimos peticiones POST
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  // El token lo leemos de las variables de entorno de Netlify
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Falta configurar GITHUB_TOKEN en Netlify' })
    };
  }

  try {
    // Le pedimos a GitHub que ejecute el robot (igual que antes)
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
      return {
        statusCode: respuesta.status,
        body: JSON.stringify({ error: 'GitHub rechazó la petición', detalle: errorData })
      };
    }

    // Si todo sale bien, le avisamos a la página
    return {
      statusCode: 200,
      body: JSON.stringify({ mensaje: '¡Orden enviada a GitHub!' })
    };

  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Error interno de Netlify', detalle: error.message })
    };
  }
};