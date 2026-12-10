(() => {
  'use strict';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const nav = document.getElementById('nav');
  const toggle = nav.querySelector('.nav__toggle');
  const links = nav.querySelector('.nav__links');

  let ticking = false;
  const pilas = [];                     // pilas de pantallas con scroll (ver initPilas)
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      nav.classList.toggle('is-scrolled', window.scrollY > 8);
      drift();
      updatePortada();
      updateBanner();
      updatePilas();
      updateProgreso();
      ticking = false;
    });
  };

  function closeMenu() {
    toggle.setAttribute('aria-expanded', 'false');
    links.classList.remove('is-open');
  }
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    links.classList.toggle('is-open', open);
  });
  links.addEventListener('click', (e) => { if (e.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

  const navLinks = [...links.querySelectorAll('a')].filter((a) => a.getAttribute('href').startsWith('#'));
  const byId = new Map(navLinks.map((a) => [a.getAttribute('href').slice(1), a]));
  const setActive = (id) => navLinks.forEach((a) => {
    if (byId.get(id) === a) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  });

  if ('IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) setActive(entry.target.id); });
    }, { rootMargin: '-40% 0px -55% 0px' });
    byId.forEach((_, id) => { const el = document.getElementById(id); if (el) sectionObserver.observe(el); });

    const hero = document.querySelector('.hero');
    if (hero) new IntersectionObserver(([e]) => { if (e.isIntersecting) setActive(''); }, { threshold: 0.6 }).observe(hero);

    const revealObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        obs.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));
  } else {
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-in'));
  }

  const track = document.querySelector('.carousel__track');
  if (track) {
    const set = track.querySelector('.carousel__set');
    const clone = set.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.querySelectorAll('img').forEach((img) => { img.alt = ''; img.loading = 'eager'; });
    track.appendChild(clone);

    const PX_PER_SECOND = 55;
    const setDuration = () => {
      const w = set.getBoundingClientRect().width;
      if (w) track.style.setProperty('--marquee-duration', `${Math.max(20, w / PX_PER_SECOND)}s`);
    };
    setDuration();
    window.addEventListener('resize', setDuration, { passive: true });
    window.addEventListener('load', setDuration);
  }

  const drifters = [...document.querySelectorAll('[data-drift]')];
  function drift() {
    if (reduceMotion.matches) return;
    drifters.forEach((el) => {
      const factor = parseFloat(el.dataset.drift) || 0;
      const rect = el.parentElement.getBoundingClientRect();
      const offset = (window.innerHeight / 2 - rect.top - rect.height / 2) * factor;
      el.style.setProperty('--drift', `${offset.toFixed(1)}px`);
    });
  }

  // Portada de las páginas de proyecto: arranca inclinada y se aplana a medida que se hace scroll
  const portada = document.querySelector('.portada__card');
  const mobileMQ = window.matchMedia('(max-width: 768px)');
  function updatePortada() {
    if (!portada) return;
    if (reduceMotion.matches) {
      portada.style.removeProperty('--rx');
      portada.style.removeProperty('--sc');
      return;
    }
    const vh = window.innerHeight;
    const top = portada.parentElement.getBoundingClientRect().top + window.scrollY;   // posición de la portada en la página
    const from = Math.max(0, top - vh);          // empieza a aplanarse cuando entra por abajo (o desde el inicio si ya se ve)
    const to = Math.max(from + 1, top - vh * 0.14);   // queda plana cuando llega cerca del borde superior
    const t = Math.min(1, Math.max(0, (window.scrollY - from) / (to - from)));
    const scaleFrom = mobileMQ.matches ? 0.92 : 1.05;
    portada.style.setProperty('--rx', `${(20 * (1 - t)).toFixed(2)}deg`);
    portada.style.setProperty('--sc', (scaleFrom + (1 - scaleFrom) * t).toFixed(4));
  }


  /* Banner a ancho completo: la imagen se desplaza un poco más lento que la página */
  const bannerImg = document.querySelector('.proy__banner img');
  function updateBanner() {
    if (!bannerImg) return;
    if (reduceMotion.matches) { bannerImg.style.removeProperty('--by'); return; }
    const r = bannerImg.parentElement.getBoundingClientRect();
    const vh = window.innerHeight;
    const p = Math.max(-1, Math.min(1, ((r.top + r.height / 2) - vh / 2) / (vh / 2 + r.height / 2)));
    bannerImg.style.setProperty('--by', (-p * 3.2).toFixed(2) + '%');
  }

  /* Microinteracciones: progreso de lectura, copiar colores y letras del espécimen */
  let progresoEl = null;
  function updateProgreso() {
    if (!progresoEl) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    progresoEl.style.setProperty('--p', p.toFixed(4));
  }

  function initMicro() {
    if (document.body.classList.contains('pagina-proyecto')) {
      progresoEl = document.createElement('div');
      progresoEl.className = 'progreso';
      progresoEl.setAttribute('aria-hidden', 'true');
      progresoEl.innerHTML = '<span class="progreso__barra"></span>';
      document.body.appendChild(progresoEl);
      updateProgreso();
    }

    // Espécimen tipográfico: cada letra reacciona por separado (el texto completo queda para lectores de pantalla)
    document.querySelectorAll('.tipo__n, .tipo__l').forEach((p) => {
      const t = p.textContent.trim();
      const pares = /\s/.test(t);                       // "Aa Bb Cc": cada par reacciona como una unidad
      if (pares) p.classList.add('tipo__l--par');
      const unidades = pares ? t.split(/\s+/) : Array.from(t);
      p.innerHTML = '<span class="sr-only">' + t + '</span>' +
        unidades.map((c) => '<span class="tipo__c' + (pares ? ' tipo__par' : '') + '" aria-hidden="true">' + c + '</span>').join('');
    });

    // Colores copiables
    const hexes = document.querySelectorAll('.paleta__hex');
    if (!hexes.length) return;
    hexes.forEach((h) => {
      const v = h.textContent.trim();
      h.setAttribute('role', 'button');
      h.setAttribute('tabindex', '0');
      h.setAttribute('aria-label', 'Copiar color ' + v);
    });

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.innerHTML = '<span class="toast__dot" aria-hidden="true"></span><span class="toast__txt"></span>';
    document.body.appendChild(toast);
    const dot = toast.querySelector('.toast__dot');
    const txt = toast.querySelector('.toast__txt');
    let toastTimer = 0;

    function avisar(hex, ok) {
      txt.textContent = ok ? 'Copiado ' + hex : 'No se pudo copiar ' + hex;
      dot.style.background = hex;
      toast.classList.add('is-on');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('is-on'), 1900);
    }
    function copiar(texto) {
      if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(texto);
      return new Promise((ok, fail) => {
        const ta = document.createElement('textarea');
        ta.value = texto; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:-100px;opacity:0';
        document.body.appendChild(ta); ta.select();
        let hecho = false;
        try { hecho = document.execCommand('copy'); } catch (e) { hecho = false; }
        ta.remove();
        hecho ? ok() : fail();
      });
    }
    function destello(el) {
      if (!el) return;
      el.classList.remove('is-copiado'); void el.offsetWidth; el.classList.add('is-copiado');
      setTimeout(() => el.classList.remove('is-copiado'), 600);
    }
    function copiarColor(hexEl, muestra) {
      if (!hexEl) return;
      const v = hexEl.textContent.trim();
      copiar(v).then(() => avisar(v, true), () => avisar(v, false));
      destello(muestra);
    }

    document.addEventListener('click', (e) => {
      const h = e.target.closest('.paleta__hex');
      if (h) {
        const li = h.closest('li');
        copiarColor(h, li ? li.querySelector('.paleta__color') : h.closest('.pt') && null);
        if (!li) {                                   // teléfono con paleta: la muestra es el círculo del mismo índice
          const pt = h.closest('.pt');
          const i = Array.prototype.indexOf.call(pt.querySelectorAll('.pt__n'), h.closest('.pt__n'));
          destello(pt.querySelectorAll('.pt__c')[i]);
        }
        return;
      }
      const m = e.target.closest('.paleta__color');
      if (m && m.closest('li')) { copiarColor(m.closest('li').querySelector('.paleta__hex'), m); return; }
      const c = e.target.closest('.pt__c');
      if (c) {
        const pt = c.closest('.pt');
        const i = Array.prototype.indexOf.call(pt.querySelectorAll('.pt__c'), c);
        copiarColor(pt.querySelectorAll('.pt__n .paleta__hex')[i], c);
      }
    });
    document.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('paleta__hex')) {
        e.preventDefault(); e.target.click();
      }
    });
  }

  // Trazo que sigue al cursor en todo el sitio: solo con mouse y sin "reducir movimiento"
  initTrazo();
  initAcordeon();
  initPilas();
  initCarruseles();
  initArcos();
  initBaraja();
  initVisor();
  initTelVideo();
  initMicro();

  /* Visor de pantallas del sitio de Reload: la activa a la izquierda y las vecinas desenfocadas. Avanza con las flechas, con el teclado,
     al tocar una vecina o al deslizar; del último vuelve al primero. La línea de abajo marca la posición (índice / (total − 1)). */
  function initVisor() {
    document.querySelectorAll('[data-visor]').forEach(function (root) {
      var slides = Array.prototype.slice.call(root.querySelectorAll('.visor__slide'));
      var N = slides.length;
      var escena = root.querySelector('.visor__escena');
      var info = root.querySelector('.visor__info');
      var tEl = root.querySelector('.visor__t'), dEl = root.querySelector('.visor__d');
      var nEl = root.querySelector('.visor__n b');
      if (N < 2 || !escena) return;
      var lo = -Math.floor((N - 1) / 2), act = 0, tok = 0, tTexto = 0;
      var pad = function (k) { return (k < 10 ? '0' : '') + k; };
      var rel = function (i, a) { return ((((i - a - lo) % N) + N) % N) + lo; };
      escena.tabIndex = 0;
      escena.setAttribute('aria-label', 'Pantallas del sitio. Usa las flechas del teclado para cambiar de pantalla.');

      // Las pantallas cargan antes de llegar: así la siguiente ya está lista cuando se pasa
      if ('IntersectionObserver' in window) {
        var cerca = new IntersectionObserver(function (es) {
          if (!es[0].isIntersecting) return;
          slides.forEach(function (s) { var im = s.querySelector('img'); if (im) im.loading = 'eager'; });
          cerca.disconnect();
        }, { rootMargin: '700px 0px' });
        cerca.observe(root);
      }

      function marcar() {
        slides.forEach(function (s, i) { s.setAttribute('aria-hidden', i === act ? 'false' : 'true'); });
        if (nEl) nEl.textContent = pad(act + 1);
        root.style.setProperty('--p', (act / (N - 1)).toFixed(4));
      }

      function texto(i, animar) {
        var s = slides[i], mio = ++tok;
        clearTimeout(tTexto);
        var poner = function () { tEl.textContent = s.dataset.t; dEl.textContent = s.dataset.d; };
        if (!animar) { info.classList.remove('is-out'); poner(); return; }
        info.classList.add('is-out');
        tTexto = setTimeout(function () { if (mio !== tok) return; poner(); info.classList.remove('is-out'); }, 220);
      }

      function aplicar(nuevo, animar) {
        slides.forEach(function (s, i) {
          var o = rel(i, nuevo), antes = parseInt(s.dataset.p, 10);
          var salto = Math.abs(o - antes) > 1;               // la que da la vuelta por detrás: salta sin recorrer la pista
          if (salto) s.style.transition = 'none';
          s.dataset.p = o;
          s.style.setProperty('--o', o);
          if (salto) { void s.offsetWidth; s.style.transition = ''; }
        });
        act = nuevo;
        marcar();
        texto(act, animar);
      }

      function ir(dir) { aplicar(((act + dir) % N + N) % N, !reduceMotion.matches); }

      root.querySelectorAll('.visor__btn').forEach(function (b) {
        b.addEventListener('click', function () { ir(parseInt(b.dataset.dir, 10)); });
      });
      escena.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); ir(1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); ir(-1); }
        else if (e.key === 'Home') { e.preventDefault(); aplicar(0, !reduceMotion.matches); }
        else if (e.key === 'End') { e.preventDefault(); aplicar(N - 1, !reduceMotion.matches); }
      });

      // Tocar una vecina la trae al frente; deslizar o arrastrar pasa a la siguiente o a la anterior
      var x0 = null, y0 = 0, movio = false;
      escena.addEventListener('pointerdown', function (e) { if (e.button > 0) return; x0 = e.clientX; y0 = e.clientY; movio = false; });
      escena.addEventListener('pointercancel', function () { x0 = null; });
      escena.addEventListener('pointerup', function (e) {
        if (x0 === null) return;
        var dx = e.clientX - x0, dy = e.clientY - y0;
        x0 = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) { movio = true; ir(dx < 0 ? 1 : -1); }
      });
      escena.addEventListener('click', function (e) {
        if (movio) { movio = false; return; }
        var s = e.target.closest ? e.target.closest('.visor__slide') : null;
        if (!s) return;
        var p = parseInt(s.dataset.p, 10);
        if (p === 1 || p === -1) ir(p);
      });
      marcar();
    });
  }

  /* Teléfono con video en bucle: parte solo (sin controles) y se detiene mientras no se ve o la pestaña está oculta.
     Si el navegador bloquea el inicio automático (ahorro de energía), lo reintenta con el primer gesto de la persona. */
  function initTelVideo() {
    document.querySelectorAll('[data-tv]').forEach(function (fig) {
      var v = fig.querySelector('video');
      if (!v) return;
      var visible = false, esperando = false;
      v.muted = true; v.loop = true;

      function alGesto() { esperando = false; sync(); }
      function esperarGesto() {
        if (esperando) return;
        esperando = true;
        ['pointerdown', 'touchstart', 'keydown', 'wheel'].forEach(function (ev) {
          window.addEventListener(ev, alGesto, { once: true, passive: true });
        });
      }
      function sync() {
        if (visible && !document.hidden) {
          var p = v.play();
          if (p && p.catch) p.catch(esperarGesto);
        } else { v.pause(); }
      }

      document.addEventListener('visibilitychange', sync);
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (ents) { visible = ents[0].isIntersecting; sync(); }, { threshold: .2 }).observe(fig);
      } else { visible = true; sync(); }
    });
  }

  /* Baraja de pantallas del onboarding: la activa va al centro y las vecinas quedan atenuadas y desenfocadas.
     Se cambia tocando una vecina, con los botones y puntos, con las flechas del teclado o arrastrando;
     si nadie la toca, avanza sola mientras está a la vista (no con "reducir movimiento"). */
  function initBaraja() {
    document.querySelectorAll('[data-baraja]').forEach(function (root) {
      var cartas = Array.prototype.slice.call(root.querySelectorAll('.baraja__card'));
      var dots = Array.prototype.slice.call(root.querySelectorAll('.baraja__dot'));
      var escena = root.querySelector('.baraja__escena');
      var info = root.querySelector('.baraja__info');
      var nEl = root.querySelector('.baraja__n b');
      var tEl = root.querySelector('.baraja__t');
      var dEl = root.querySelector('.baraja__d');
      var N = cartas.length;
      if (N < 2 || !escena) return;
      var lo = -Math.floor((N - 1) / 2), hi = lo + N - 1;
      var act = 0, pos = [], pend = null, pendT = 0, capT = 0, autoT = 0;
      var detenida = false, visible = false, encima = false, arrastrando = false, ini = null, dx = 0, evitaClick = false;
      var lugar = function (i, a) { return ((((i - a - lo) % N) + N) % N) + lo; };

      cartas.forEach(function (c, i) { pos[i] = lugar(i, 0); });
      escena.tabIndex = 0;
      escena.setAttribute('aria-label', 'Pantallas del onboarding. Usa las flechas del teclado para cambiar de pantalla.');
      marcar();

      function marcar() {
        cartas.forEach(function (c, i) { c.setAttribute('aria-hidden', i === act ? 'false' : 'true'); });
        dots.forEach(function (d, i) {
          d.classList.toggle('is-on', i === act);
          if (i === act) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
        });
      }
      function texto() {
        var c = cartas[act];
        nEl.textContent = ('0' + (act + 1)).slice(-2);
        tEl.textContent = c.getAttribute('data-t');
        dEl.textContent = c.getAttribute('data-d');
      }
      function leyenda() {
        clearTimeout(capT);
        if (reduceMotion.matches) { texto(); return; }
        info.classList.add('is-out');
        capT = setTimeout(function () { texto(); info.classList.remove('is-out'); }, 200);
      }
      /* Las cartas que dan la vuelta salen por un lado (se desvanecen) y vuelven a entrar por el otro */
      function vaciar() {
        if (!pend) return;
        clearTimeout(pendT);
        var f = pend; pend = null; f();
      }
      function ir(destino) {
        destino = ((destino % N) + N) % N;
        if (destino === act) return;
        vaciar();
        var da = destino - act;
        if (da > N / 2) da -= N; else if (da < -N / 2) da += N;
        var vuelta = [];
        cartas.forEach(function (c, i) {
          var sinVuelta = pos[i] - da, nueva = lugar(i, destino);
          if (!reduceMotion.matches && (sinVuelta < lo || sinVuelta > hi)) {
            var izq = sinVuelta < lo;
            c.setAttribute('data-pos', izq ? 'out-l' : 'out-r');
            vuelta.push({ c: c, entra: izq ? 'out-r' : 'out-l', nueva: nueva });
          } else {
            c.setAttribute('data-pos', String(nueva));
          }
          pos[i] = nueva;
        });
        if (vuelta.length) {
          pend = function () {
            vuelta.forEach(function (v) {
              v.c.classList.add('is-snap');
              v.c.setAttribute('data-pos', v.entra);
              void v.c.offsetWidth;
              v.c.classList.remove('is-snap');
              v.c.setAttribute('data-pos', String(v.nueva));
            });
          };
          pendT = setTimeout(vaciar, 260);
        }
        act = destino;
        marcar();
        leyenda();
      }
      function usuario(destino) { detenida = true; clearTimeout(autoT); ir(destino); }

      root.querySelectorAll('.baraja__btn').forEach(function (b) {
        b.addEventListener('click', function () { usuario(act + parseInt(b.getAttribute('data-dir'), 10)); });
      });
      dots.forEach(function (d) {
        d.addEventListener('click', function () { usuario(parseInt(d.getAttribute('data-i'), 10)); });
      });
      escena.addEventListener('keydown', function (e) {
        var k = e.key;
        if (k === 'ArrowRight') { e.preventDefault(); usuario(act + 1); }
        else if (k === 'ArrowLeft') { e.preventDefault(); usuario(act - 1); }
        else if (k === 'Home') { e.preventDefault(); usuario(0); }
        else if (k === 'End') { e.preventDefault(); usuario(N - 1); }
      });
      escena.addEventListener('click', function (e) {
        if (evitaClick) return;
        var c = e.target.closest ? e.target.closest('.baraja__card') : null;
        if (!c) return;
        var i = cartas.indexOf(c);
        if (i > -1 && i !== act) usuario(i);
      });

      /* Arrastre: las cartas siguen al dedo (las vecinas algo menos) y al soltar cambia si pasó de 48 px */
      escena.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        ini = { x: e.clientX, id: e.pointerId }; dx = 0; arrastrando = false;
      });
      escena.addEventListener('pointermove', function (e) {
        if (!ini || e.pointerId !== ini.id) return;
        dx = e.clientX - ini.x;
        if (!arrastrando && Math.abs(dx) > 6) {
          arrastrando = true; vaciar();
          root.classList.add('is-drag');
          try { escena.setPointerCapture(ini.id); } catch (err) {}
        }
        if (arrastrando) root.style.setProperty('--drag', Math.max(-220, Math.min(220, dx)).toFixed(1) + 'px');
      });
      function soltar(e) {
        if (!ini || (e && e.pointerId !== ini.id)) return;
        var fue = arrastrando, d = dx;
        ini = null; arrastrando = false;
        if (!fue) return;
        root.classList.remove('is-drag');
        root.style.removeProperty('--drag');
        evitaClick = true; setTimeout(function () { evitaClick = false; }, 0);
        if (Math.abs(d) >= 48) usuario(act + (d < 0 ? 1 : -1));
      }
      escena.addEventListener('pointerup', soltar);
      escena.addEventListener('pointercancel', soltar);

      /* Avance solo: únicamente a la vista, sin cursor encima, y se apaga para siempre cuando la persona la usa */
      function programar() {
        clearTimeout(autoT);
        if (detenida || !visible || encima || document.hidden || reduceMotion.matches) return;
        autoT = setTimeout(function () { ir(act + 1); programar(); }, 4200);
      }
      escena.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { encima = true; clearTimeout(autoT); } });
      escena.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { encima = false; programar(); } });
      document.addEventListener('visibilitychange', programar);
      reduceMotion.addEventListener('change', programar);
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) {
          visible = es[0].isIntersecting;
          programar();
        }, { threshold: 0.5 }).observe(escena);
      }
    });
  }

  /* Galería de pantallas: se abre la que se señala (cursor), se enfoca o se toca */
  function initAcordeon() {
    document.querySelectorAll('.acordeon').forEach(function (ac) {
      var paneles = Array.prototype.slice.call(ac.querySelectorAll('.acordeon__p'));
      function abrir(p) {
        paneles.forEach(function (q) {
          var on = q === p;
          q.classList.toggle('is-open', on);
          q.setAttribute('aria-expanded', on ? 'true' : 'false');
        });
      }
      paneles.forEach(function (p) {
        p.addEventListener('pointerenter', function (ev) { if (ev.pointerType === 'mouse') abrir(p); });
        p.addEventListener('focus', function () { abrir(p); });
        p.addEventListener('click', function () { abrir(p); });
      });
    });
  }

  /* Galería en arco: los teléfonos se apoyan en una curva; se arrastra (con inercia), se usa la rueda
     horizontal, las flechas del teclado o los botones, y siempre se detiene con uno al centro. */
  function initArcos() {
    document.querySelectorAll('.arco').forEach(function (el) {
      var vista = el.querySelector('.arco__vista');
      var items = Array.prototype.slice.call(el.querySelectorAll('.arco__item'));
      var n = items.length;
      if (!vista || n < 3) return;
      var cont = el.querySelector('.arco__cont b');
      var estado = el.querySelector('.arco__estado');
      var nombres = items.map(function (it) { var c = it.querySelector('.arco__nombre'); return c ? c.textContent.replace(/^\s*\d+\s*/, '') : ''; });

      var W = 0, pw = 0, esp = 0, R = 1, paso = 0.18;
      var pos = 0, target = 0, activo = -1;
      var raf = 0, ultimo = 0, arrastrando = false, inicio = 0, x0 = 0, movido = 0, vel = 0, ultX = 0, ultT = 0, pidx = null;
      var tRueda = 0;

      function medir() {
        W = vista.clientWidth;
        var movil = W < 640;
        pw = movil ? W * 0.46 : Math.min(W * 0.18, 240);
        esp = pw * (movil ? 1.18 : 1.22);
        paso = (movil ? 13 : 10.5) * Math.PI / 180;
        R = esp / paso;
        el.style.setProperty('--pw', pw.toFixed(1) + 'px');
        var arriba = pw * 0.14;
        el.style.setProperty('--arriba', arriba.toFixed(1) + 'px');
        var ph = items[0].offsetHeight || pw * 2.3;
        var caida = R * (1 - Math.cos(paso * (movil ? 1.1 : 1.7)));
        vista.style.height = Math.round(arriba + ph + caida + 6) + 'px';
      }

      function dibujar() {
        var mitad = n / 2;
        for (var i = 0; i < n; i++) {
          var d = i - pos;
          d = ((d + mitad) % n + n) % n - mitad;            // distancia más corta sobre el círculo de n teléfonos
          var a = d * paso;
          var x = R * Math.sin(a), y = R * (1 - Math.cos(a));
          var it = items[i];
          it.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + a.toFixed(4) + 'rad)';
          it.style.visibility = Math.abs(x) > W / 2 + pw * 0.85 ? 'hidden' : 'visible';
          it.style.zIndex = String(100 - Math.round(Math.abs(d) * 10));
        }
        var act = ((Math.round(target) % n) + n) % n;
        if (act !== activo) {
          activo = act;
          items.forEach(function (it, i) { if (i === act) it.setAttribute('aria-current', 'true'); else it.removeAttribute('aria-current'); });
          if (cont) cont.textContent = ('0' + (act + 1)).slice(-2);
          if (estado) estado.textContent = 'Pantalla ' + (act + 1) + ' de ' + n + ': ' + nombres[act];
        }
      }

      function tick(t) {
        var dt = Math.min(0.05, (t - ultimo) / 1000 || 0.016);
        ultimo = t;
        pos += (target - pos) * (1 - Math.exp(-dt * (arrastrando ? 22 : 7.5)));   // suavizado independiente de los fps
        if (!arrastrando && Math.abs(target - pos) < 0.0008) { pos = target; dibujar(); raf = 0; return; }
        dibujar();
        raf = requestAnimationFrame(tick);
      }
      function mover() {
        if (reduceMotion.matches) { pos = target; dibujar(); return; }
        if (!raf) { ultimo = performance.now(); raf = requestAnimationFrame(tick); }
      }
      function ir(delta) { target = Math.round(target) + delta; mover(); }
      function irA(i) {
        var cur = Math.round(target);
        var d = (((i - cur) % n) + n) % n;
        if (d > n / 2) d -= n;
        target = cur + d; mover();
      }

      vista.addEventListener('pointerdown', function (ev) {
        if (ev.pointerType === 'mouse' && ev.button !== 0) return;
        arrastrando = true; movido = 0; vel = 0; pidx = ev.pointerId;
        x0 = ev.clientX; ultX = ev.clientX; ultT = performance.now();
        target = pos; inicio = pos;                              // "agarra" la galería donde esté
        vista.classList.add('is-arrastrando');
        try { vista.setPointerCapture(ev.pointerId); } catch (e) {}
        mover();
      });
      vista.addEventListener('pointermove', function (ev) {
        if (!arrastrando || ev.pointerId !== pidx) return;
        var dx = ev.clientX - x0;
        movido = Math.max(movido, Math.abs(dx));
        target = inicio - dx / esp;
        var t = performance.now();
        if (t > ultT) vel = 0.8 * vel + 0.2 * (-(ev.clientX - ultX) / esp) / ((t - ultT) / 1000);
        ultX = ev.clientX; ultT = t;
      });
      function soltar(ev) {
        if (!arrastrando || (ev && ev.pointerId !== pidx)) return;
        arrastrando = false;
        vista.classList.remove('is-arrastrando');
        try { vista.releasePointerCapture(pidx); } catch (e) {}
        if (movido > 6) {
          if (performance.now() - ultT > 90) vel = 0;           // se detuvo antes de soltar: sin empuje
          target = Math.round(target + Math.max(-4, Math.min(4, vel * 0.22)));
        } else if (ev && ev.type === 'pointerup') {
          var it = ev.target && ev.target.closest ? ev.target.closest('.arco__item') : null;
          if (!it) { var el2 = document.elementFromPoint(ev.clientX, ev.clientY); it = el2 && el2.closest ? el2.closest('.arco__item') : null; }
          if (it) { irA(items.indexOf(it)); return; }
          target = Math.round(target);
        } else {
          target = Math.round(target);
        }
        mover();
      }
      vista.addEventListener('pointerup', soltar);
      vista.addEventListener('pointercancel', soltar);

      vista.addEventListener('wheel', function (ev) {
        if (Math.abs(ev.deltaX) <= Math.abs(ev.deltaY)) return;   // el scroll vertical de la página no se toca
        ev.preventDefault();
        target += ev.deltaX / (esp * 1.4);
        clearTimeout(tRueda);
        tRueda = setTimeout(function () { target = Math.round(target); mover(); }, 140);
        mover();
      }, { passive: false });

      vista.addEventListener('keydown', function (ev) {
        if (ev.key === 'ArrowRight') { ev.preventDefault(); ir(1); }
        else if (ev.key === 'ArrowLeft') { ev.preventDefault(); ir(-1); }
        else if (ev.key === 'Home') { ev.preventDefault(); irA(0); }
        else if (ev.key === 'End') { ev.preventDefault(); irA(n - 1); }
      });
      var bPrev = el.querySelector('.arco__btn--prev'), bNext = el.querySelector('.arco__btn--next');
      if (bPrev) bPrev.addEventListener('click', function () { ir(-1); });
      if (bNext) bNext.addEventListener('click', function () { ir(1); });
      // las imágenes se piden todas cuando la galería se acerca a la pantalla (así no hay huecos al arrastrar)
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (es) {
          if (es.some(function (e) { return e.isIntersecting; })) {
            el.querySelectorAll('img[loading="lazy"]').forEach(function (im) { im.loading = 'eager'; });
            io.disconnect();
          }
        }, { rootMargin: '700px 0px' });
        io.observe(el);
      }

      el.classList.add('arco--viva');
      medir(); dibujar();
      if ('ResizeObserver' in window) new ResizeObserver(function () { medir(); dibujar(); }).observe(el);
      else window.addEventListener('resize', function () { medir(); dibujar(); }, { passive: true });
      window.addEventListener('load', function () { medir(); dibujar(); });
    });
  }

  /* Pila de pantallas: el scroll dentro de la sección pasa de una a otra */
  function initCarruseles() {
    document.querySelectorAll('.carrusel').forEach(function (el) {
      var cartas = Array.prototype.slice.call(el.querySelectorAll('.carrusel__carta'));
      var n = cartas.length;
      if (n < 2) return;
      var titulo = el.querySelector('.carrusel__mask > span');
      var nombre = el.querySelector('.carrusel__nombre');
      var desc = el.querySelector('.carrusel__desc');
      var cont = el.querySelector('.carrusel__cont b');
      var pila = el.querySelector('.carrusel__pila');
      var idx = 0, ocupado = false, tok = 0, anims = [];
      var pad = function (k) { return (k < 10 ? '0' : '') + k; };
      var dist = function (i) { return (i - idx + n) % n; };
      var sinTrans = function (c, fn) { c.classList.add('sin-trans'); fn(); void c.offsetWidth; c.classList.remove('sin-trans'); };

      function texto(i, animar) {
        var c = cartas[i], mio = ++tok;
        anims.forEach(function (a) { a.cancel(); });
        anims = [];
        var poner = function () { titulo.textContent = c.dataset.t; nombre.textContent = c.dataset.n; desc.textContent = c.dataset.s; cont.textContent = pad(i + 1); };
        if (!animar || !titulo.animate) { poner(); return; }
        var els = [titulo, nombre, desc];
        var fuera = els.map(function (nd, k) {
          return nd.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: k === 0 ? 'translateY(-105%)' : 'translateY(-40%)', opacity: k === 0 ? 1 : 0 }],
            { duration: 240, delay: k * 35, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' });
        });
        anims = fuera;
        Promise.all(fuera.map(function (a) { return a.finished; })).then(function () {
          if (mio !== tok) return;
          fuera.forEach(function (a) { a.cancel(); });
          poner();
          anims = els.map(function (nd, k) {
            return nd.animate([{ transform: k === 0 ? 'translateY(105%)' : 'translateY(40%)', opacity: k === 0 ? 1 : 0 }, { transform: 'translateY(0)', opacity: 1 }],
              { duration: 520, delay: 40 + k * 80, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' });
          });
        }).catch(function () {});
      }

      function ir(dir) {
        if (ocupado) return;
        var viejo = idx, anima = !reduceMotion.matches;
        idx = (idx + dir + n) % n;
        ocupado = true;
        setTimeout(function () { ocupado = false; }, anima ? 560 : 0);
        if (dir > 0) {                                  // la de adelante sale hacia la derecha y se va al fondo de la pila
          var sale = cartas[viejo];
          cartas.forEach(function (c, i) { c.dataset.d = i === viejo ? 'out' : dist(i); });
          if (anima) setTimeout(function () { sinTrans(sale, function () { sale.dataset.d = dist(viejo); }); }, 780);
          else sale.dataset.d = dist(viejo);
        } else {                                        // la anterior vuelve desde la derecha
          var entra = cartas[idx];
          if (anima) sinTrans(entra, function () { entra.dataset.d = 'out'; });
          cartas.forEach(function (c, i) { c.dataset.d = dist(i); });
        }
        marcar();
        texto(idx, anima);
      }

      function marcar() { cartas.forEach(function (c, i) { c.setAttribute('aria-hidden', i === idx ? 'false' : 'true'); }); }
      marcar();

      el.querySelector('.carrusel__btn--prev').addEventListener('click', function () { ir(-1); });
      el.querySelector('.carrusel__btn--next').addEventListener('click', function () { ir(1); });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); ir(1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); ir(-1); }
      });
      var x0 = null, y0 = 0;                            // deslizar con el dedo o arrastrar con el mouse
      pila.addEventListener('pointerdown', function (e) { x0 = e.clientX; y0 = e.clientY; });
      pila.addEventListener('pointercancel', function () { x0 = null; });
      pila.addEventListener('pointerup', function (e) {
        if (x0 === null) return;
        var dx = e.clientX - x0, dy = e.clientY - y0;
        x0 = null;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) ir(dx < 0 ? 1 : -1);
      });
      el.classList.add('carrusel--viva');
    });
  }

  var PILA_PAN = 0.55;                             // fracción de cada tramo en que la página de la pantalla activa se desplaza; el resto es la vuelta
  function initPilas() {
    var enabled = function () { return !reduceMotion.matches; };
    document.querySelectorAll('.pila').forEach(function (el) {
      var cartas = Array.prototype.slice.call(el.querySelectorAll('.pila__carta'));
      var items = Array.prototype.slice.call(el.querySelectorAll('.pila__item'));
      var pista = el.querySelector('.pila__pista');
      var pila = { el: el, cartas: cartas, items: items, pista: pista, activo: -1, viva: false };
      items.forEach(function (it, i) {
        it.addEventListener('click', function () {
          if (!pila.viva) return;
          var top = pista.getBoundingClientRect().top + window.scrollY;
          var rango = pista.offsetHeight - window.innerHeight;
          window.scrollTo({ top: top + (i / (cartas.length - 1 + PILA_PAN)) * rango + 1, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
        });
      });
      pilas.push(pila);
    });
    var sync = function () {
      pilas.forEach(function (pl) {
        pl.viva = enabled();
        pl.el.classList.toggle('pila--viva', pl.viva);
        if (!pl.viva) pl.cartas.forEach(function (c) { c.style.transform = c.style.opacity = c.style.visibility = ''; c.style.removeProperty('--dim'); c.style.removeProperty('--py'); });
      });
      updatePilas();
    };
    reduceMotion.addEventListener('change', sync);
    sync();
  }

  function updatePilas() {
    for (var k = 0; k < pilas.length; k++) {
      var pl = pilas[k];
      if (!pl.viva) continue;
      var n = pl.cartas.length;
      var r0 = pl.pista.getBoundingClientRect();
      var rango = Math.max(1, pl.pista.offsetHeight - window.innerHeight);
      var t = Math.min(1, Math.max(0, -r0.top / rango));
      var sp = t * (n - 1 + PILA_PAN);             // 0 … n-1+PAN: cada pantalla ocupa un tramo de largo 1
      var fl = Math.min(n - 1, Math.floor(sp)), fr = sp - fl;
      var pan = Math.min(1, Math.max(0, fr / PILA_PAN));   // cuánto se desplazó la página de la pantalla activa
      pan = pan * pan * (3 - 2 * pan);
      var ee = fl >= n - 1 ? 0 : Math.min(1, Math.max(0, (fr - PILA_PAN) / (1 - PILA_PAN))); ee = ee * ee * (3 - 2 * ee);
      var q = fl + ee;
      var U = Math.min(window.innerWidth, 1680) / 1280;
      var asomo = 30 * U, caida = 46 * U;
      for (var i = 0; i < n; i++) {
        var c = pl.cartas[i], r = i - q, ty = 0, sc = 1, rx = 0, op = 1, dim = 0;
        if (r > 0) {                               // detrás: asoma hacia arriba, más chica y más oscura
          var d = Math.min(r, 4);
          ty = -d * asomo; sc = 1 - d * 0.055; dim = Math.min(.55, d * .13);
          op = r > 3 ? Math.max(0, 1 - (r - 3) * 1.6) : 1;
        } else {                                   // la de adelante se cae hacia el frente
          var f = Math.min(1, -r);
          ty = f * caida; rx = -f * 72; op = Math.max(0, 1 - f * 1.25);
        }
        c.style.transform = 'translateY(' + ty.toFixed(1) + 'px) rotateX(' + rx.toFixed(2) + 'deg) scale(' + sc.toFixed(4) + ')';
        c.style.opacity = op.toFixed(3);
        c.style.visibility = op <= 0.005 ? 'hidden' : 'visible';
        c.style.setProperty('--dim', dim.toFixed(3));
        c.style.setProperty('--py', ((i < fl ? 1 : i === fl ? pan : 0) * 100).toFixed(2) + '%');
      }
      var act = Math.round(Math.min(n - 1, Math.max(0, q)));
      if (act !== pl.activo) {
        pl.activo = act;
        pl.items.forEach(function (it, i) {
          var on = i === act;
          it.classList.toggle('is-on', on);
          if (on) it.setAttribute('aria-current', 'true'); else it.removeAttribute('aria-current');
        });
      }
    }
  }

  function initTrazo() {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const LINE_WIDTH = 6;       // grosor máximo (px)
    const DECAY = 800;          // ms que tarda en desvanecerse
    const BREAK_MS = 120;       // pausa que corta un trazo y empieza otro
    const MIN_FACTOR = 0.35;    // grosor mínimo al ir rápido
    const SPEED_SCALE = 0.12;   // cuánto afina la velocidad
    const MAX_POINTS = 600, MAX_STROKES = 40, MAX_DPR = 2;

    let canvas = null, ctx = null, color = '#8FD0F5';
    let strokes = [], active = null, lastTime = 0, raf = 0;
    let size = { w: 0, h: 0 };

    const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

    function resize() {
      const w = window.innerWidth, h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      size = { w, h };
    }

    function push(x, y, t) {
      if (!active || t - lastTime > BREAK_MS) {
        active = [];
        strokes.push(active);
        if (strokes.length > MAX_STROKES) strokes.shift();
      }
      const prev = active[active.length - 1];
      let w = LINE_WIDTH;
      if (prev) {
        const speed = Math.hypot(x - prev.x, y - prev.y) / Math.max(1, t - prev.t);
        w = LINE_WIDTH * clamp(1 - speed * SPEED_SCALE, MIN_FACTOR, 1);
      }
      active.push({ x, y, t, w });
      if (active.length > MAX_POINTS) active.shift();
      lastTime = t;
    }

    function onMove(e) {
      if (e.pointerType === 'touch') return;
      const evs = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
      (evs.length ? evs : [e]).forEach((ev) => push(ev.clientX, ev.clientY, ev.timeStamp));
      if (!raf) raf = requestAnimationFrame(draw);
    }

    function onLeave() {
      active = null;
      strokes = [];
      if (ctx) ctx.clearRect(0, 0, size.w, size.h);
    }

    function drawStroke(pts, now) {
      const age = (p) => clamp(1 - (now - p.t) / DECAY, 0, 1);
      if (pts.length < 2) return;
      if (pts.length === 2) {
        const [a, b] = pts;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
        ctx.globalAlpha = age(b); ctx.lineWidth = b.w; ctx.stroke();
        return;
      }
      for (let i = 1; i < pts.length - 1; i++) {
        const p = pts[i - 1], c = pts[i], n = pts[i + 1];
        const a = age(c);
        if (a <= 0) continue;
        const mpx = (p.x + c.x) / 2, mpy = (p.y + c.y) / 2;
        const mnx = (c.x + n.x) / 2, mny = (c.y + n.y) / 2;
        ctx.beginPath();
        ctx.moveTo(mpx, mpy);                       // de punto medio a punto medio: curvas continuas sin solaparse
        ctx.quadraticCurveTo(c.x, c.y, mnx, mny);
        ctx.globalAlpha = a; ctx.lineWidth = c.w; ctx.stroke();
      }
    }

    function draw() {
      raf = 0;
      if (!ctx) return;
      const now = performance.now();
      ctx.clearRect(0, 0, size.w, size.h);
      ctx.lineCap = 'butt'; ctx.lineJoin = 'round'; ctx.strokeStyle = color;
      strokes.forEach((s) => {
        while (s.length && now - s[0].t > DECAY) s.shift();
        drawStroke(s, now);
      });
      ctx.globalAlpha = 1;
      strokes = strokes.filter((s) => s.length);
      if (strokes.length) raf = requestAnimationFrame(draw);   // el bucle se detiene solo cuando no queda trazo
    }

    function mount() {
      if (canvas) return;
      color = getComputedStyle(document.documentElement).getPropertyValue('--trazo').trim() || color;
      canvas = document.createElement('canvas');
      canvas.className = 'trazo';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(canvas);
      ctx = canvas.getContext('2d');
      resize();
      window.addEventListener('resize', resize, { passive: true });
      document.addEventListener('pointermove', onMove, { passive: true });
      document.documentElement.addEventListener('pointerleave', onLeave, { passive: true });
    }

    function unmount() {
      if (!canvas) return;
      window.removeEventListener('resize', resize);
      document.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      if (raf) cancelAnimationFrame(raf);
      raf = 0; strokes = []; active = null;
      canvas.remove();
      canvas = ctx = null;
    }

    const sync = () => (finePointer.matches && !reduceMotion.matches ? mount() : unmount());
    finePointer.addEventListener('change', sync);
    reduceMotion.addEventListener('change', sync);
    sync();
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();
})();
