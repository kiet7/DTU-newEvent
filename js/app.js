/* Khởi động trang: router (#/su-kien/:id), header khi cuộn, link cuộn tới section */
(function () {
  const DEFAULT_TITLE = document.title;
  const listPage = document.getElementById('list-page');
  const detailPage = document.getElementById('detail-page');
  let current = null;
  let homeScroll = 0;

  function showHome() {
    if (current === 'home') return;
    const fromDetail = current === 'detail';
    current = 'home';
    listPage.classList.remove('page-hidden');
    detailPage.classList.add('page-hidden');
    document.body.classList.remove('view-detail');
    document.title = DEFAULT_TITLE;
    window.NeuralBg?.rebuild();
    if (fromDetail) window.scrollTo({ top: homeScroll, behavior: 'instant' });
  }

  function showDetail(id) {
    if (current === 'home') homeScroll = window.scrollY;
    current = 'detail';
    listPage.classList.add('page-hidden');
    detailPage.classList.remove('page-hidden');
    document.body.classList.add('view-detail');
    window.scrollTo({ top: 0, behavior: 'instant' });
    DetailPage.load(id);
  }

  function route() {
    const m = location.hash.match(/^#\/su-kien\/([^/?#]+)/);
    if (m) showDetail(decodeURIComponent(m[1]));
    else showHome();
  }

  // Link cuộn tới section (#su-kien, #lich...) — luôn về trang chủ trước
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-scroll]');
    if (!a) return;
    e.preventDefault();
    const target = document.querySelector(a.getAttribute('href'));
    if (current !== 'home') { location.hash = '#/'; }
    requestAnimationFrame(() => target?.scrollIntoView({ behavior: 'smooth' }));
  });

  // Header: trong suốt trên hero, navy khi cuộn
  const header = document.getElementById('header');
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Link đăng nhập hệ thống quản lý
  const loginUrl = window.APP_CONFIG?.doanUiUrl || 'http://localhost:5173';
  document.getElementById('login-btn').href = loginUrl;
  document.getElementById('footer-login').href = loginUrl;

  window.App = {
    go(path) {
      if (path === '/' && current !== 'home') location.hash = '#/';
    },
  };

  window.addEventListener('hashchange', route);
  route();
  ListPage.init();
  HomeSections.init();
})();
