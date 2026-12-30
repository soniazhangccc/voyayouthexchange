function isValidEmail(value) {
  return value.length <= 254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value);
}
function isValidPhone(value) {
  const digits = value.replace(/\D/g, '');
  return /^[+()0-9 .-]{6,30}$/.test(value) && digits.length >= 7 && digits.length <= 15;
}
function isValidWechat(value) {
  return /^[A-Za-z0-9_-]{5,30}$/.test(value) && /[A-Za-z]/.test(value);
}

document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.navlinks');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? '关闭导航菜单' : '打开导航菜单');
    });
    nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }));
  }

  document.querySelectorAll('[data-inquiry-form]').forEach((form) => {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const values = new FormData(form);
      const email = String(values.get('email') || '').trim();
      const phone = String(values.get('phone') || '').trim();
      const message = String(values.get('message') || '').trim();
      const note = form.querySelector('.inquiry-form-note');
      const submit = form.querySelector('[type="submit"]');
      const emailField = form.elements.namedItem('email');
      const phoneField = form.elements.namedItem('phone');
      const isEnglish = document.documentElement.lang.toLowerCase().startsWith('en');
      const emailOk = isValidEmail(email);
      const contactOk = isValidPhone(phone) || isValidWechat(phone);
      if (!emailOk || !contactOk) {
        note.classList.add('is-error');
        note.textContent = isEnglish
          ? (emailOk
              ? 'Please enter a valid phone number (7–15 digits) or WeChat ID (5–30 letters, numbers, _ or -).'
              : 'Please enter a valid email address and either a phone number or WeChat ID.')
          : (emailOk
              ? '请填写有效的手机号（7–15 位数字）或微信号（5–30 位字母、数字、下划线或连字符）。'
              : '请填写有效邮箱，并在手机号或微信号中填写一项。');
        if (emailOk) emailField.removeAttribute('aria-invalid');
        else emailField.setAttribute('aria-invalid', 'true');
        if (contactOk) phoneField.removeAttribute('aria-invalid');
        else phoneField.setAttribute('aria-invalid', 'true');
        (!emailOk ? emailField : phoneField).focus();
        return;
      }
      emailField.removeAttribute('aria-invalid');
      phoneField.removeAttribute('aria-invalid');
      note.classList.remove('is-error');
      submit.disabled = true;
      submit.setAttribute('aria-busy', 'true');
      note.textContent = document.documentElement.lang.toLowerCase().startsWith('en') ? 'Sending your inquiry…' : '正在提交咨询…';
      try {
        const response = await fetch('https://api.voyayouthexchange.com/api/inquiry', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({ email, phone, message, website: String(values.get('website') || '') })
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.success) throw new Error(result.error || 'send_failed');
        form.reset();
        note.classList.remove('is-error');
        note.textContent = document.documentElement.lang.toLowerCase().startsWith('en')
          ? 'Inquiry submitted. Thank you for contacting Voya.'
          : '咨询信息已提交，感谢联系 Voya。';
      } catch {
        note.classList.add('is-error');
        note.textContent = document.documentElement.lang.toLowerCase().startsWith('en')
          ? 'We could not send your inquiry right now. Please try again or use the contact details on this page.'
          : '暂时未能提交，请稍后重试，或使用本页列出的联系方式联系团队。';
      } finally {
        submit.disabled = false;
        submit.removeAttribute('aria-busy');
      }
    });
  });

  const modal = document.querySelector('#destination-modal');
  if (!modal) return;
  const closeButton = modal.querySelector('.destination-modal-close');
  const image = modal.querySelector('#destination-modal-image');
  const isEnglish = document.documentElement.lang.toLowerCase().startsWith('en');
  const labels = isEnglish
    ? { history: 'A little history', culture: 'Culture & everyday life', sights: 'Places to explore', note: 'Destinations are shared for inspiration. Actual work locations and travel plans depend on your Sponsor, position, available time, and program rules.', close: 'Close destination details', imageAlt: (name) => `A view of ${name}` }
    : { history: '城市印记', culture: '文化与日常', sights: '值得探索', note: '这里的目的地介绍仅作文化与旅行灵感。实际工作地点和旅行安排，以 Sponsor、岗位、可用时间及项目规则为准。', close: '关闭地点介绍', imageAlt: (name) => `${name}风景` };
  modal.querySelectorAll('[data-modal-label]').forEach((heading) => {
    const key = heading.dataset.modalLabel;
    heading.textContent = labels[key] || '';
  });
  closeButton.setAttribute('aria-label', labels.close);
  modal.querySelector('#destination-modal-note').textContent = labels.note;

  const destinations = {
    'new-york': {
      zh: { title: 'New York City', region: '纽约州 · 城市与文化', lead: '一座由不同街区共同写成的城市，艺术、建筑和各地风味在日常生活里自然相遇。', history: '纽约从重要港口成长为移民汇聚的国际都市。城市天际线不断变化，而街区的多元面貌至今仍讲述着人们迁徙、相遇与扎根的故事。', culture: '可以在博物馆与剧院感受艺术，也可以沿着社区街道发现小店、咖啡馆和来自世界各地的餐桌。这里适合放慢脚步，按街区认识城市。', sights: ['中央公园', '大都会艺术博物馆', '布鲁克林大桥', '切尔西市场与周边街区'] },
      en: { title: 'New York City', region: 'New York · City & culture', lead: 'A city shaped by distinct neighborhoods, where art, architecture, and flavors from around the world meet in everyday life.', history: 'New York grew from an important harbor into a global city shaped by generations of newcomers. Its skyline keeps changing, while neighborhood streets continue to tell stories of arrival, exchange, and belonging.', culture: 'Spend time in museums and theaters, or wander into independent shops, cafés, and kitchens from across the world. New York is best discovered one neighborhood at a time.', sights: ['Central Park', 'The Metropolitan Museum of Art', 'Brooklyn Bridge', 'Chelsea Market and nearby streets'] }
    },
    washington: {
      zh: { title: 'Washington, D.C.', region: '美国首都 · 历史与博物馆', lead: '纪念性建筑、免费博物馆和绿意街区交织，让历史与当代生活在步行之间相遇。', history: '作为美国首都，华盛顿的国家广场汇集了许多重要纪念场所与公共文化机构。春季樱花也为城市的林荫水岸带来柔和的季节色彩。', culture: '从史密森尼博物馆到乔治城的街道与咖啡馆，这座城市既有庄重的公共空间，也有适合慢慢探索的社区生活。', sights: ['国家广场与纪念建筑', '史密森尼博物馆群', '潮汐湖与樱花步道', '国会图书馆'] },
      en: { title: 'Washington, D.C.', region: 'The U.S. capital · History & museums', lead: 'Monuments, free museums, and leafy neighborhoods bring history and contemporary city life together on foot.', history: 'As the U.S. capital, Washington’s National Mall brings together public landmarks and cultural institutions. In spring, cherry blossoms add a softer seasonal color along the city’s waterfront paths.', culture: 'From the Smithsonian museums to Georgetown’s streets and cafés, the city balances landmark spaces with neighborhoods made for a slower afternoon.', sights: ['The National Mall and memorials', 'The Smithsonian museums', 'Tidal Basin paths and cherry blossoms', 'Library of Congress'] }
    },
    'grand-canyon': {
      zh: { title: 'Grand Canyon', region: '亚利桑那州 · 自然与国家公园', lead: '层层展开的峡谷地貌随着光线变化呈现不同色彩，是一处令人重新感受自然尺度的地方。', history: '科罗拉多河长期塑造了这里的峡谷地貌。岩层记录着漫长的地质变化，这片区域也承载着原住民社区与土地之间延续至今的联系。', culture: '在这里，体验往往来自安静地看、走与聆听。步道、观景点和访客中心帮助人们理解地貌，也提醒大家尊重脆弱的自然环境。', sights: ['南缘观景点', 'Rim Trail 步道', 'Desert View 瞭望塔', 'Grand Canyon Village 与访客中心'] },
      en: { title: 'Grand Canyon', region: 'Arizona · Nature & national parks', lead: 'Layers of canyon rock shift in color with the light, offering a striking sense of the scale of the natural world.', history: 'The Colorado River has shaped this landscape over immense spans of time. Its rock layers record geological change, and the region remains deeply connected to Indigenous communities and their enduring relationship with the land.', culture: 'The experience here is often about looking, walking, and listening. Trails, viewpoints, and visitor centers help explain the landscape while encouraging care for a fragile environment.', sights: ['South Rim viewpoints', 'The Rim Trail', 'Desert View Watchtower', 'Grand Canyon Village and visitor centers'] }
    },
    'san-francisco': {
      zh: { title: 'San Francisco', region: '加利福尼亚州 · 海湾与街区', lead: '海湾景色、起伏街道与各具气质的社区，让这座城市在紧凑尺度中呈现丰富层次。', history: '旧金山因港口与淘金热时期的迁徙而快速发展，也长期连接着太平洋两岸。城市的建筑与街区记录了不同年代、不同文化的交汇。', culture: '从唐人街到海滨市场，饮食、公共交通和街区生活都很有辨识度。乘坐缆车或沿海湾步行，能感受到城市与地形之间的紧密关系。', sights: ['金门大桥', '渡轮大厦市场', '唐人街', '缆车与海滨步道'] },
      en: { title: 'San Francisco', region: 'California · Bay & neighborhoods', lead: 'Bay views, steep streets, and neighborhoods with distinct character give this compact city many layers to explore.', history: 'San Francisco grew through its harbor and the movement of people during the Gold Rush era, and it has long connected communities across the Pacific. Its architecture and neighborhoods reflect many periods of cultural exchange.', culture: 'From Chinatown to the waterfront market, food, transit, and neighborhood life have a strong local character. A cable car ride or a walk by the bay shows how closely the city is shaped by its landscape.', sights: ['Golden Gate Bridge', 'Ferry Building Marketplace', 'Chinatown', 'Cable cars and the waterfront'] }
    },
    'new-orleans': {
      zh: { title: 'New Orleans', region: '路易斯安那州 · 音乐与街区', lead: '现场音乐、独特建筑和浓郁风味交织，构成一座节奏鲜明、适合步行感受的城市。', history: '新奥尔良位于密西西比河入海的重要通道，法国、西班牙及加勒比海等多种文化影响在这里留下痕迹。城市港口历史与社区传统共同塑造了它的风貌。', culture: '爵士乐不只存在于舞台，也常出现在街角与社区活动中。克里奥尔与卡真风味、游行传统和富有层次的建筑，让日常生活也充满声音与色彩。', sights: ['法国区', 'Frenchmen Street 音乐街区', '花园区历史街道', '密西西比河滨步道'] },
      en: { title: 'New Orleans', region: 'Louisiana · Music & neighborhoods', lead: 'Live music, distinctive architecture, and layered flavors create a city with a rhythm best experienced on foot.', history: 'Set along a major route to the Gulf of Mexico, New Orleans reflects French, Spanish, Caribbean, and other cultural influences. Its port history and neighborhood traditions continue to shape the city’s character.', culture: 'Jazz is part of everyday life, from neighborhood gatherings to music on the street. Creole and Cajun flavors, parade traditions, and colorful architecture add texture to the city’s daily rhythm.', sights: ['The French Quarter', 'Frenchmen Street music venues', 'Garden District historic streets', 'Mississippi Riverfront paths'] }
    },
    'miami-keys': {
      zh: { title: 'Miami & the Florida Keys', region: '佛罗里达州 · 海岸与多元文化', lead: '从迈阿密的海滨街区到佛罗里达群岛的海岸风光，这片区域适合感受阳光、海洋与多元文化。', history: '迈阿密位于美国东南海岸，长期与加勒比海地区保持紧密联系。装饰艺术风格建筑与不断发展的滨海社区，呈现出城市不同阶段的面貌。', culture: '英语与西班牙语在日常生活中并行，音乐、餐饮和街头艺术也汇聚了多种加勒比与拉美影响。向南延伸的群岛则展现出更悠缓的海岛节奏。', sights: ['南海滩装饰艺术历史区', '小哈瓦那 Calle Ocho', '比斯坎湾海滨', '佛罗里达群岛与 Key West'] },
      en: { title: 'Miami & the Florida Keys', region: 'Florida · Coast & culture', lead: 'From Miami’s waterfront neighborhoods to the islands of the Florida Keys, this region invites you to experience sunshine, ocean, and cultural variety.', history: 'On the southeastern coast, Miami has long maintained close ties with the Caribbean. Art Deco buildings and evolving waterfront neighborhoods reveal different chapters in the city’s growth.', culture: 'English and Spanish share space in daily life, while music, food, and street art reflect Caribbean and Latin American influences. Farther south, the Keys offer a slower island pace.', sights: ['South Beach Art Deco Historic District', 'Calle Ocho in Little Havana', 'Biscayne Bay waterfront', 'The Florida Keys and Key West'] }
    }
  };

  let previousFocus = null;
  let activeCard = null;
  function openDestination(card) {
    const destination = destinations[card.dataset.destination]?.[isEnglish ? 'en' : 'zh'];
    if (!destination) return;
    previousFocus = card;
    activeCard = card;
    card.setAttribute('aria-expanded', 'true');
    modal.querySelector('#destination-modal-title').textContent = destination.title;
    modal.querySelector('#destination-modal-region').textContent = destination.region;
    modal.querySelector('#destination-modal-lead').textContent = destination.lead;
    modal.querySelector('#destination-modal-history').textContent = destination.history;
    modal.querySelector('#destination-modal-culture').textContent = destination.culture;
    image.src = card.querySelector('img').getAttribute('src');
    image.alt = labels.imageAlt(destination.title);
    const sights = modal.querySelector('#destination-modal-sights');
    sights.replaceChildren(...destination.sights.map((sight) => {
      const item = document.createElement('li');
      item.textContent = sight;
      return item;
    }));
    modal.hidden = false;
    document.body.classList.add('modal-open');
    closeButton.focus({ preventScroll: true });
  }
  function closeModal() {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    if (activeCard) activeCard.setAttribute('aria-expanded', 'false');
    if (previousFocus) previousFocus.focus({ preventScroll: true });
    activeCard = null;
    previousFocus = null;
  }
  document.querySelectorAll('.destination-card[data-destination]').forEach((card) => {
    card.setAttribute('aria-expanded', 'false');
    card.addEventListener('click', () => openDestination(card));
  });
  modal.querySelectorAll('[data-modal-close]').forEach((control) => control.addEventListener('click', closeModal));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeModal();
    if (event.key === 'Tab' && !modal.hidden) {
      const focusable = [...modal.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')];
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (focusable.length === 1 && document.activeElement === first) {
        event.preventDefault();
        first.focus();
        return;
      }
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
});

/* Baidu link submission */
(function () {
  var bp = document.createElement('script');
  var curProtocol = window.location.protocol.split(':')[0];
  if (curProtocol === 'https') {
    bp.src = 'https://zz.bdstatic.com/linksubmit/push.js';
  } else {
    bp.src = 'http://push.zhanzhang.baidu.com/push.js';
  }
  var s = document.getElementsByTagName('script')[0];
  if (s && s.parentNode) s.parentNode.insertBefore(bp, s);
})();
