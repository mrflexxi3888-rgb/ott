const state = {
  content: null,
  adminToken: null
};

const api = {
  getContent: () => fetch('/api/content').then((res) => res.json()),
  discover: (type) => fetch(`/api/discover?type=${type}`).then((res) => res.json()),
  search: (q) => fetch(`/api/search?q=${encodeURIComponent(q)}`).then((res) => res.json()),
  login: (password) =>
    fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password })
    }).then(async (res) => {
      if (!res.ok) {
        throw new Error((await res.json()).error || 'Login failed');
      }
      return res.json();
    }),
  saveContent: (payload, token) =>
    fetch('/api/admin/content', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    }).then(async (res) => {
      if (!res.ok) {
        throw new Error((await res.json()).error || 'Save failed');
      }
      return res.json();
    })
};

function posterUrl(path) {
  return path ? `https://image.tmdb.org/t/p/w500${path}` : 'https://placehold.co/500x750/1d1f40/ffffff?text=CineBloom';
}

function renderCards(node, items) {
  node.innerHTML = items
    .filter((item) => item.media_type !== 'person')
    .map((item) => {
      const title = item.title || item.name || 'Untitled';
      const score = Number(item.vote_average || 0).toFixed(1);
      const date = item.release_date || item.first_air_date || 'TBA';
      return `<article class="card">
        <img src="${posterUrl(item.poster_path)}" alt="${title}"/>
        <div class="card-body">
          <strong>${title}</strong>
          <p>⭐ ${score} • ${date}</p>
        </div>
      </article>`;
    })
    .join('');
}

function renderContent(content) {
  document.getElementById('siteName').textContent = content.siteName;
  document.getElementById('tagline').textContent = content.tagline;
  document.getElementById('heroMessage').textContent = content.heroMessage;

  document.getElementById('categories').innerHTML = content.categories.map((cat) => `<span class="chip">${cat}</span>`).join('');

  document.getElementById('noticeBoard').innerHTML = content.notices
    .map((notice) => `<div class="notice"><strong>${notice.title}:</strong> ${notice.message}</div>`)
    .join('');
}

async function loadDiscover() {
  const [movies, series] = await Promise.all([api.discover('movie'), api.discover('tv')]);
  renderCards(document.getElementById('moviesGrid'), movies.results || []);
  renderCards(document.getElementById('seriesGrid'), series.results || []);
}

async function bootstrap() {
  state.content = await api.getContent();
  renderContent(state.content);
  await loadDiscover();
}

document.getElementById('refreshMovies').addEventListener('click', async () => {
  const movies = await api.discover('movie');
  renderCards(document.getElementById('moviesGrid'), movies.results || []);
});

document.getElementById('refreshSeries').addEventListener('click', async () => {
  const series = await api.discover('tv');
  renderCards(document.getElementById('seriesGrid'), series.results || []);
});

document.getElementById('searchInput').addEventListener('input', async (event) => {
  const q = event.target.value.trim();
  if (!q) {
    document.getElementById('searchGrid').innerHTML = '';
    return;
  }
  const result = await api.search(q);
  renderCards(document.getElementById('searchGrid'), result.results || []);
});

const adminModal = document.getElementById('adminModal');

document.getElementById('adminOpen').addEventListener('click', () => {
  adminModal.showModal();
});

document.getElementById('closeAdmin').addEventListener('click', () => {
  adminModal.close();
});

document.getElementById('adminLogin').addEventListener('click', async () => {
  const password = document.getElementById('adminPassword').value;
  try {
    const data = await api.login(password);
    state.adminToken = data.token;
    document.getElementById('adminEditor').classList.remove('hidden');
    document.getElementById('contentEditor').value = JSON.stringify(state.content, null, 2);
  } catch (error) {
    alert(error.message);
  }
});

document.getElementById('saveContent').addEventListener('click', async () => {
  try {
    const payload = JSON.parse(document.getElementById('contentEditor').value);
    await api.saveContent(payload, state.adminToken);
    state.content = payload;
    renderContent(payload);
    alert('Content saved successfully ✨');
  } catch (error) {
    alert(`Save failed: ${error.message}`);
  }
});

bootstrap();
