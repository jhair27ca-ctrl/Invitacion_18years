const SUPABASE_URL = 'https://faordzxwqrrusaxjqike.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Os62BAjsb3EWOqOJY4u_MQ_rWVyQN5Q';
const PARTY_DATE = Date.parse('2026-12-31T21:30:00-05:00');
const WHATSAPP = '51981995393';

const byId = id => document.getElementById(id);

function updateCountdown() {
  const remaining = Math.max(0, PARTY_DATE - Date.now());
  const totalSeconds = Math.floor(remaining / 1000);
  const values = {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor(totalSeconds / 3600) % 24,
    minutes: Math.floor(totalSeconds / 60) % 60,
    seconds: totalSeconds % 60
  };
  for (const [id, value] of Object.entries(values)) {
    byId(id).textContent = id === 'days' ? String(value) : String(value).padStart(2, '0');
  }
  byId('countdown-ended').hidden = remaining > 0;
}
updateCountdown();
const countdownTimer = setInterval(() => {
  updateCountdown();
  if (Date.now() >= PARTY_DATE) clearInterval(countdownTimer);
}, 1000);

const music = byId('bg-music');
const musicButton = byId('music-btn');
function updateMusicButton() {
  const playing = !music.paused;
  musicButton.setAttribute('aria-pressed', String(playing));
  byId('music-btn-text').textContent = playing ? 'Pausar música' : 'Reproducir música';
}
music.addEventListener('play', updateMusicButton);
music.addEventListener('pause', updateMusicButton);
musicButton.addEventListener('click', async () => {
  byId('music-status').textContent = '';
  if (!music.paused) {
    music.pause();
    return;
  }
  try {
    await music.play();
  } catch {
    byId('music-status').textContent = 'No se pudo reproducir la música. Inténtalo de nuevo.';
    updateMusicButton();
  }
});

byId('copy-btn').addEventListener('click', async () => {
  const number = byId('yape-number').textContent.trim();
  try {
    await navigator.clipboard.writeText(number);
    byId('copy-status').textContent = 'Número copiado.';
  } catch {
    byId('copy-status').textContent = 'Puedes seleccionar y copiar el número manualmente.';
  }
});

async function initializeRsvp() {
  const status = byId('rsvp-status');
  const form = byId('rsvp-form');
  const submit = byId('submit-btn');
  const code = new URLSearchParams(window.location.search).get('invitado')?.trim().toLowerCase();
  if (!code) {
    status.textContent = 'Abre el enlace personal que recibiste por WhatsApp para confirmar tu asistencia.';
    return;
  }
  if (!window.supabase) {
    status.textContent = 'No se pudo conectar con el servicio de invitaciones. Inténtalo más tarde.';
    return;
  }
  try {
    const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    const { data: guest, error } = await client.from('invitados')
      .select('nombre,estado,pases').eq('codigo', code).maybeSingle();
    if (error) throw error;
    if (!guest) {
      status.textContent = 'No encontramos esta invitación. Revisa el enlace personal.';
      return;
    }
    if (guest.estado === 'Confirmado') {
      status.textContent = 'Hola, ' + guest.nombre + '. Tu asistencia ya fue registrada.';
      return;
    }
    byId('guest-name').value = guest.nombre;
    const assigned = Number(guest.pases);
    const limit = Number.isInteger(assigned) && assigned >= 1 ? Math.min(assigned, 5) : 5;
    const count = byId('guest-count');
    for (let n = 1; n <= limit; n++) {
      const option = document.createElement('option');
      option.value = String(n);
      option.textContent = n + (n === 1 ? ' persona' : ' personas');
      count.appendChild(option);
    }
    status.textContent = 'Selecciona cuántas personas asistirán con tu invitación.';
    form.hidden = false;
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const selected = Number(count.value);
      if (!Number.isInteger(selected) || selected < 1 || selected > limit || submit.disabled) return;
      submit.disabled = true;
      submit.textContent = 'Guardando…';
      status.textContent = 'Registrando tu asistencia…';
      try {
        const { data: updated, error: updateError } = await client.from('invitados')
          .update({ estado: 'Confirmado', pases: selected })
          .eq('codigo', code).select('codigo').maybeSingle();
        if (updateError || !updated) throw updateError || new Error('Sin registro actualizado');
        const message = '¡Hola César! Soy ' + guest.nombre + ' y confirmo mi asistencia a tus 18 años. Con pase para ' + selected + ' persona(s). ¡Nos vemos el 31!';
        byId('whatsapp-link').href = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(message);
        form.hidden = true;
        status.textContent = 'Confirmación guardada.';
        byId('rsvp-success').hidden = false;
        celebrateConfirmation();
      } catch {
        status.textContent = 'No se pudo guardar la confirmación. Inténtalo de nuevo.';
        submit.disabled = false;
        submit.textContent = 'Guardar confirmación';
      }
    });
  } catch {
    status.textContent = 'No se pudo consultar la invitación. Inténtalo de nuevo más tarde.';
  }
}
initializeRsvp();


const envelope = byId('gala-envelope');
const envelopeTrigger = byId('envelope-trigger');
const envelopeClose = byId('envelope-close');
const giftLetter = byId('gift-letter');

function setEnvelopeOpen(open) {
  envelope.classList.toggle('is-open', open);
  envelopeTrigger.setAttribute('aria-expanded', String(open));
  giftLetter.inert = !open;
  envelopeTrigger.hidden = open;
  envelopeClose.hidden = !open;
  byId('envelope-hint').textContent = open ? 'Tu carta está abierta' : 'Toca el sello para abrir el sobre';
  if (open) {
    byId('copy-btn').focus({ preventScroll: true });
  } else {
    envelopeTrigger.focus({ preventScroll: true });
  }
}
envelopeTrigger.addEventListener('click', () => setEnvelopeOpen(true));
envelopeClose.addEventListener('click', () => setEnvelopeOpen(false));

function celebrateConfirmation() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = byId('confetti-canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const width = window.innerWidth;
  const height = window.innerHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.scale(ratio, ratio);
  const colors = ['#f9e39a', '#d4af37', '#b98b28', '#4d83d5', '#204f9b', '#ffffff'];
  const pieces = Array.from({ length: 170 }, (_, i) => {
    const fromLeft = i % 2 === 0;
    return {
      x: fromLeft ? width * .18 : width * .82,
      y: height * .65,
      vx: (fromLeft ? 1 : -1) * (2 + Math.random() * 7),
      vy: -7 - Math.random() * 11,
      size: 5 + Math.random() * 6,
      angle: Math.random() * Math.PI,
      spin: (Math.random() - .5) * .2,
      color: colors[i % colors.length]
    };
  });
  let start;
  let previous;
  function draw(time) {
    if (start === undefined) start = time;
    const dt = previous === undefined ? 1 : Math.min((time - previous) / 16.67, 2);
    previous = time;
    const elapsed = time - start;
    ctx.clearRect(0, 0, width, height);
    ctx.globalAlpha = Math.max(0, Math.min(1, (3400 - elapsed) / 700));
    for (const piece of pieces) {
      piece.x += piece.vx * dt;
      piece.y += piece.vy * dt;
      piece.vy += .19 * dt;
      piece.vx *= Math.pow(.993, dt);
      piece.angle += piece.spin * dt;
      ctx.save();
      ctx.translate(piece.x, piece.y);
      ctx.rotate(piece.angle);
      ctx.fillStyle = piece.color;
      ctx.fillRect(-piece.size / 2, -piece.size / 3, piece.size, piece.size * .65);
      ctx.restore();
    }
    if (elapsed < 3400) {
      requestAnimationFrame(draw);
    } else {
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, width, height);
    }
  }
  requestAnimationFrame(draw);
}

if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: .08 });
  document.querySelectorAll('.section-block').forEach(section => {
    section.classList.add('reveal-ready');
    observer.observe(section);
  });
}
