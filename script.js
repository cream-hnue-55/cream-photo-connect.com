import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  addDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyB9bzmMYjRwKFM01JmrDFoHTdyvdiM87gII",
  authDomain: "photographyconnect-94810.firebaseapp.com",
  projectId: "photographyconnect-94810",
  storageBucket: "photographyconnect-94810.firebasestorage.app",
  messagingSenderId: "817726270514",
  appId: "1:817726270514:web:8dc88859706c57049a202b",
  measurementId: "G-148REJGC16"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const firestoreDb = getFirestore(app);
const userStatusEl = document.getElementById("user-status");
const loginEmailEl = document.getElementById("login-email");
const loginPasswordEl = document.getElementById("login-password");
const btnLoginEl = document.getElementById("btn-login");
const btnLogoutEl = document.getElementById("btn-logout");
const postFormEl = document.getElementById("post-form");
const postTitleEl = document.getElementById("post-title");
const postTopicEl = document.getElementById("post-topic");
const postImageUrlEl = document.getElementById("post-image-url");
const postListEl = document.getElementById("post-list");

let currentUser = null;
let isCurrentUserAdmin = false;
let latestPhotos = [];

async function checkAdminRole(uid) {
  try {
    const snap = await getDoc(doc(firestoreDb, "users", uid));
    return snap.exists() && snap.data().role === "admin";
  } catch (err) {
    console.error("Lỗi kiểm tra quyền:", err);
    return false;
  }
}

function renderFirestorePosts() {
  if (!postListEl) return;
  postListEl.innerHTML = "";

  if (latestPhotos.length === 0) {
    postListEl.innerHTML = "<p>Chưa có bài ảnh nào trên Firestore.</p>";
    return;
  }

  latestPhotos.forEach((item) => {
    const card = document.createElement("article");
    card.className = "firestore-post-card";

    const canDelete =
      currentUser && (currentUser.uid === item.authorId || isCurrentUserAdmin);

    card.innerHTML = `
      <img src="${item.imageUrl}" alt="${item.title || "Ảnh"}" style="max-width: 100%; height: auto; display: block;">
      <div>
        <h4>${item.title || "Không có tiêu đề"}</h4>
        <small>Chủ đề: ${item.topic || "chung"}</small>
      </div>
    `;

    if (canDelete) {
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.textContent = "Xóa";
      delBtn.addEventListener("click", async () => {
        try {
          await deleteDoc(doc(firestoreDb, "photos", item.id));
        } catch (err) {
          alert("Không thể xóa bài: " + err.message);
        }
      });
      card.appendChild(delBtn);
    }

    postListEl.appendChild(card);
  });
}

if (btnLoginEl) {
  btnLoginEl.addEventListener("click", async () => {
    const email = loginEmailEl?.value.trim() || "";
    const password = loginPasswordEl?.value || "";
    if (!email || !password) {
      alert("Vui lòng nhập đầy đủ email và mật khẩu.");
      return;
    }
    try {
      await signInWithEmailAndPassword(auth, email, password);
      if (loginPasswordEl) loginPasswordEl.value = "";
    } catch (err) {
      alert("Đăng nhập thất bại: " + err.message);
    }
  });
}

if (btnLogoutEl) {
  btnLogoutEl.addEventListener("click", async () => {
    try {
      await signOut(auth);
    } catch (err) {
      alert("Đăng xuất thất bại: " + err.message);
    }
  });
}

if (postFormEl) {
  postFormEl.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!currentUser) {
      alert("Bạn cần đăng nhập để đăng bài.");
      return;
    }

    const title = postTitleEl?.value.trim() || "";
    const topic = postTopicEl?.value.trim() || "chung";
    const imageUrl = postImageUrlEl?.value.trim() || "";
    if (!title || !imageUrl) return;

    try {
      await addDoc(collection(firestoreDb, "photos"), {
        title,
        topic,
        imageUrl,
        authorId: currentUser.uid,
        authorEmail: currentUser.email || "",
        createdAt: serverTimestamp()
      });
      postFormEl.reset();
    } catch (err) {
      alert("Đăng bài thất bại: " + err.message);
    }
  });
}

onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  if (user) {
    isCurrentUserAdmin = await checkAdminRole(user.uid);
    if (userStatusEl) {
      userStatusEl.textContent = isCurrentUserAdmin
        ? `Admin: ${user.email}`
        : `Đã đăng nhập: ${user.email}`;
    }
    if (loginEmailEl) loginEmailEl.style.display = "none";
    if (loginPasswordEl) loginPasswordEl.style.display = "none";
    if (btnLoginEl) btnLoginEl.style.display = "none";
    if (btnLogoutEl) btnLogoutEl.style.display = "inline-block";
    if (postFormEl) postFormEl.style.display = "block";
  } else {
    isCurrentUserAdmin = false;
    if (userStatusEl) userStatusEl.textContent = "Chưa đăng nhập (chế độ xem)";
    if (loginEmailEl) loginEmailEl.style.display = "inline-block";
    if (loginPasswordEl) loginPasswordEl.style.display = "inline-block";
    if (btnLoginEl) btnLoginEl.style.display = "inline-block";
    if (btnLogoutEl) btnLogoutEl.style.display = "none";
    if (postFormEl) postFormEl.style.display = "none";
  }
  renderFirestorePosts();
});

const photosQuery = query(collection(firestoreDb, "photos"), orderBy("createdAt", "desc"));
onSnapshot(
  photosQuery,
  (snapshot) => {
    latestPhotos = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderFirestorePosts();
  },
  (err) => {
    console.error("Lỗi đọc collection photos:", err);
  }
);
const dropZone = document.getElementById("dropZone");
const fileInput = document.getElementById("fileInput");
const cameraInput = document.getElementById("cameraInput");
const uploadTopicSelect = document.getElementById("uploadTopicSelect");

const galleryGrid = document.getElementById("galleryGrid");
const loadMoreBtn = document.getElementById("loadMoreBtn");
const creativeGrid = document.getElementById("creativeGrid");
const photoCountEl = document.getElementById("photoCount");
const activeTopicLabelEl = document.getElementById("activeTopicLabel");
const clearUserPhotosBtn = document.getElementById("clearUserPhotosBtn");

const communitiesGrid = document.getElementById("communitiesGrid");
const topicBar = document.getElementById("topicBar");
const navBtns = document.querySelectorAll(".nav-btn");

const bookPageCard = document.getElementById("bookPageCard");
const bookPageImg = document.getElementById("bookPageImg");
const bookPageBadge = document.getElementById("bookPageBadge");
const bookPageTitle = document.getElementById("bookPageTitle");
const bookPageLead = document.getElementById("bookPageLead");
const bookPageIndicator = document.getElementById("bookPageIndicator");
const prevPageBtn = document.getElementById("prevPageBtn");
const nextPageBtn = document.getElementById("nextPageBtn");
const bookViewTopicBtn = document.getElementById("bookViewTopicBtn");
const bookUploadTopicBtn = document.getElementById("bookUploadTopicBtn");

const toggleAddCommunityBtn = document.getElementById("toggleAddCommunityBtn");
const addCommunityForm = document.getElementById("addCommunityForm");
const newCommIcon = document.getElementById("newCommIcon");
const newCommName = document.getElementById("newCommName");
const newCommLead = document.getElementById("newCommLead");

const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightboxImg");
const lightboxTitle = document.getElementById("lightboxTitle");
const lightboxCaption = document.getElementById("lightboxCaption");
const lightboxClose = document.getElementById("lightboxClose");

const TOPIC_LABELS = {
  all: "Tất cả chủ đề",
  nature: "🌿 Thiên nhiên",
  wildlife: "🦜 Chim chóc & Động thực vật",
  people: "🧑 Con người",
  space: "🌌 Vũ trụ & Thiên văn"
};

function makeSvgIllustration(svgBody) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">${svgBody}</svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

const SAMPLE_IMAGES = {
  natureMountain: makeSvgIllustration(`
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#bae6fd"/>
        <stop offset="100%" stop-color="#e0f2fe"/>
      </linearGradient>
    </defs>
    <rect width="800" height="600" fill="url(#sky)"/>
    <circle cx="630" cy="130" r="55" fill="#fde047"/>
    <path d="M0 440 L210 210 L420 440 Z" fill="#38bdf8"/>
    <path d="M250 440 L480 170 L740 440 Z" fill="#0284c7"/>
    <path d="M440 215 L480 170 L525 220 L495 235 L470 215 Z" fill="#ffffff"/>
    <rect y="430" width="800" height="170" fill="#22c55e"/>
    <path d="M0 480 Q220 440 420 490 T800 470 L800 600 L0 600 Z" fill="#16a34a"/>
  `),
  wildlifeBird: makeSvgIllustration(`
    <rect width="800" height="600" fill="#e0f2fe"/>
    <circle cx="150" cy="120" r="65" fill="#fef08a"/>
    <path d="M60 440 Q280 370 680 390" stroke="#78350f" stroke-width="18" fill="none" stroke-linecap="round"/>
    <ellipse cx="410" cy="310" rx="105" ry="72" fill="#0ea5e9"/>
    <circle cx="485" cy="245" r="46" fill="#0284c7"/>
    <polygon points="526,242 580,256 526,268" fill="#f59e0b"/>
    <circle cx="496" cy="238" r="7" fill="#0f172a"/>
    <circle cx="498" cy="236" r="2.5" fill="#ffffff"/>
    <path d="M310 315 L210 265 L250 345 Z" fill="#0369a1"/>
    <ellipse cx="395" cy="325" rx="60" ry="38" fill="#bae6fd"/>
    <line x1="395" y1="378" x2="395" y2="412" stroke="#b45309" stroke-width="8"/>
    <line x1="430" y1="376" x2="430" y2="410" stroke="#b45309" stroke-width="8"/>
  `),
  peoplePortrait: makeSvgIllustration(`
    <rect width="800" height="600" fill="#f0f9ff"/>
    <circle cx="400" cy="300" r="210" fill="#bae6fd"/>
    <circle cx="400" cy="230" r="78" fill="#fed7aa"/>
    <path d="M322 220 Q400 130 478 220 Q460 165 400 165 Q340 165 322 220 Z" fill="#1e293b"/>
    <path d="M260 510 Q275 355 400 355 Q525 355 540 510 Z" fill="#0ea5e9"/>
    <circle cx="374" cy="228" r="6" fill="#0f172a"/>
    <circle cx="426" cy="228" r="6" fill="#0f172a"/>
    <path d="M378 260 Q400 278 422 260" stroke="#9a3412" stroke-width="5" fill="none" stroke-linecap="round"/>
  `),
  spaceGalaxy: makeSvgIllustration(`
    <rect width="800" height="600" fill="#0f172a"/>
    <circle cx="120" cy="110" r="3" fill="#ffffff"/>
    <circle cx="230" cy="180" r="2" fill="#bae6fd"/>
    <circle cx="670" cy="130" r="3" fill="#fde047"/>
    <circle cx="590" cy="460" r="2.5" fill="#ffffff"/>
    <circle cx="170" cy="480" r="2" fill="#e0f2fe"/>
    <circle cx="400" cy="300" r="105" fill="#38bdf8"/>
    <ellipse cx="400" cy="300" rx="220" ry="52" transform="rotate(-18 400 300)" fill="none" stroke="#bae6fd" stroke-width="18" opacity="0.85"/>
    <circle cx="400" cy="300" r="105" fill="#0284c7" opacity="0.35"/>
  `)
};

const DB_STORAGE_KEY = "photoconnect_firestoreDb_v6";
const PAGE_SIZE = 12;

const DEFAULT_COMMUNITIES = [
  {
    id: "nature",
    icon: "🌿",
    name: "Thiên nhiên & Phong cảnh",
    members: 1280,
    joined: true,
    lead: "Khám phá vẻ đẹp hùng vĩ của núi rừng, biển xanh và ánh bình minh dịu nhẹ qua từng khung hình.",
    desc: "Chia sẻ ảnh núi rừng, biển cả, bình minh và những chuyến đi.",
    coverUrl: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=900&h=600&q=80",
    fallbackUrl: SAMPLE_IMAGES.natureMountain
  },
  {
    id: "wildlife",
    icon: "🦜",
    name: "Chim chóc & Động thực vật",
    members: 845,
    joined: false,
    lead: "Ghi lại những khoảnh khắc sống động của chim trời, hoa lá và thế giới tự nhiên quanh ta.",
    desc: "Góc dành cho người yêu chim trời, thú rừng, côn trùng và hoa lá.",
    coverUrl: "https://images.unsplash.com/photo-1444464666168-49d633b86797?auto=format&fit=crop&w=900&q=80",
    fallbackUrl: SAMPLE_IMAGES.wildlifeBird
  },
  {
    id: "people",
    icon: "🧑",
    name: "Con người & Đời sống",
    members: 1520,
    joined: false,
    lead: "Lưu giữ nụ cười, ánh mắt và những câu chuyện đời thường giản dị mà đầy cảm xúc.",
    desc: "Chân dung, khoảnh khắc đường phố và câu chuyện thường ngày.",
    coverUrl: "https://images.unsplash.com/photo-1544507888-56d73eb6046e?auto=format&fit=crop&w=900&q=80",
    fallbackUrl: SAMPLE_IMAGES.peoplePortrait
  },
  {
    id: "space",
    icon: "🌌",
    name: "Vũ trụ & Thiên văn",
    members: 610,
    joined: false,
    lead: "Ngước nhìn bầu trời đêm bao la, dải Ngân Hà lấp lánh và những vì sao xa xôi.",
    desc: "Phơi sáng bầu trời đêm, dải Ngân Hà, mặt trăng và các vì sao.",
    coverUrl: "https://images.unsplash.com/photo-1434394354979-a235cd36269d?auto=format&fit=crop&w=900&q=80",
    fallbackUrl: SAMPLE_IMAGES.spaceGalaxy
  },
  {
    id: "art",
    icon: "🎨",
    name: "Nghệ thuật & Sáng tạo",
    members: 930,
    joined: false,
    lead: "Tôn vinh những góc nhìn giàu tính thẩm mỹ, sắc màu hội họa và kiến trúc độc đáo.",
    desc: "Tranh vẽ, triển lãm, sắp đặt ánh sáng và nhiếp ảnh ý niệm.",
    coverUrl: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=900&q=80",
    fallbackUrl: SAMPLE_IMAGES.natureMountain
  },
  {
    id: "food",
    icon: "🍜",
    name: "Ẩm thực & Hương vị",
    members: 1410,
    joined: false,
    lead: "Khám phá tinh hoa món ngon ba miền, từ ẩm thực đường phố đến bàn tiệc tinh tế.",
    desc: "Chia sẻ món ăn ngon, cà phê sáng và công thức chế biến đẹp mắt.",
    coverUrl: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80",
    fallbackUrl: SAMPLE_IMAGES.peoplePortrait
  },
  {
    id: "culture",
    icon: "🏮",
    name: "Văn hóa & Truyền thống",
    members: 780,
    joined: false,
    lead: "Lưu giữ nét đẹp lễ hội, di sản kiến trúc và bản sắc văn hóa qua nhiều thế hệ.",
    desc: "Lễ hội truyền thống, áo dài, làng nghề và di tích lịch sử.",
    coverUrl: "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=900&q=80",
    fallbackUrl: SAMPLE_IMAGES.natureMountain
  },
  {
    id: "tech",
    icon: "💻",
    name: "Công nghệ & Thiết bị",
    members: 1120,
    joined: false,
    lead: "Góc chia sẻ máy ảnh, ống kính, điện thoại chụp hình và không gian làm việc hiện đại.",
    desc: "Đánh giá thiết bị chụp ảnh, phụ kiện công nghệ và góc setup đẹp.",
    coverUrl: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80",
    fallbackUrl: SAMPLE_IMAGES.spaceGalaxy
  }
];

const DEFAULT_PHOTOS = [
  {
    id: "sample-1",
    name: "Hồ nước & dãy núi tuyết xanh",
    topic: "nature",
    url: "https://images.unsplash.com/photo-1565199953730-2ea3b119ae22?auto=format&fit=crop&w=800&q=80",
    fallbackUrl: SAMPLE_IMAGES.natureMountain,
    meta: "Ảnh thực tế • Thiên nhiên",
    author: "Minh Anh",
    likes: 24,
    liked: false,
    isUserUpload: false
  },
  {
    id: "sample-2",
    name: "Chim bói cá đậu trên cành sớm",
    topic: "wildlife",
    url: "https://images.unsplash.com/photo-1444464666168-49d633b86797?auto=format&fit=crop&w=800&q=80",
    fallbackUrl: SAMPLE_IMAGES.wildlifeBird,
    meta: "Ảnh thực tế • Chim chóc",
    author: "Hoàng Nam",
    likes: 31,
    liked: false,
    isUserUpload: false
  },
  {
    id: "sample-3",
    name: "Nụ cười rạng rỡ dưới tán cây",
    topic: "people",
    url: "https://images.unsplash.com/photo-1544507888-56d73eb6046e?auto=format&fit=crop&w=800&q=80",
    fallbackUrl: SAMPLE_IMAGES.peoplePortrait,
    meta: "Ảnh thực tế • Chân dung",
    author: "Lan Phương",
    likes: 19,
    liked: false,
    isUserUpload: false
  },
  {
    id: "sample-4",
    name: "Đỉnh núi cao dưới bầu trời sao",
    topic: "space",
    url: "https://images.unsplash.com/photo-1434394354979-a235cd36269d?auto=format&fit=crop&w=800&q=80",
    fallbackUrl: SAMPLE_IMAGES.spaceGalaxy,
    meta: "Ảnh thực tế • Thiên văn",
    author: "Tuấn Kiệt",
    likes: 42,
    liked: false,
    isUserUpload: false
  },
  {
    id: "sample-5",
    name: "Sắc màu bảng vẽ & cọ nghệ thuật",
    topic: "art",
    url: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=800&q=80",
    fallbackUrl: SAMPLE_IMAGES.natureMountain,
    meta: "Ảnh thực tế • Nghệ thuật",
    author: "Hải Yến",
    likes: 29,
    liked: false,
    isUserUpload: false
  },
  {
    id: "sample-6",
    name: "Bữa ăn ấm cúng đầy màu sắc",
    topic: "food",
    url: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80",
    fallbackUrl: SAMPLE_IMAGES.peoplePortrait,
    meta: "Ảnh thực tế • Ẩm thực",
    author: "Quốc Bảo",
    likes: 37,
    liked: false,
    isUserUpload: false
  },
  {
    id: "sample-7",
    name: "Vịnh biển & nét đẹp di sản",
    topic: "culture",
    url: "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=800&q=80",
    fallbackUrl: SAMPLE_IMAGES.natureMountain,
    meta: "Ảnh thực tế • Văn hóa",
    author: "Thu Hà",
    likes: 33,
    liked: false,
    isUserUpload: false
  },
  {
    id: "sample-8",
    name: "Vi mạch & công nghệ hiện đại",
    topic: "tech",
    url: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80",
    fallbackUrl: SAMPLE_IMAGES.spaceGalaxy,
    meta: "Ảnh thực tế • Công nghệ",
    author: "Đức Minh",
    likes: 26,
    liked: false,
    isUserUpload: false
  }
];

const AUTHORS = [
  "Minh Anh", "Hoàng Nam", "Lan Phương", "Tuấn Kiệt",
  "Hải Yến", "Quốc Bảo", "Thu Hà", "Đức Minh"
];

const TOPIC_TITLES = {
  nature: "Khung cảnh thiên nhiên",
  wildlife: "Khoảnh khắc chim chóc & tự nhiên",
  people: "Nhịp sống & chân dung",
  space: "Bầu trời đêm & thiên văn",
  art: "Góc nhìn nghệ thuật",
  food: "Hương vị ẩm thực",
  culture: "Nét đẹp văn hóa",
  tech: "Thiết bị & công nghệ"
};

const CURATED_TOPIC_PHOTOS = {
  nature: [
    { name: "Hồ nước xanh và dãy núi tuyết", url: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80" },
    { name: "Rừng thông trong sương sớm", url: "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=800&q=80" },
    { name: "Thác nước giữa vách đá xanh", url: "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=800&q=80" },
    { name: "Hoàng hôn trên bãi biển", url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80" },
    { name: "Con đường mùa thu lá vàng", url: "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=800&q=80" }
  ],
  wildlife: [
    { name: "Chim ruồi bay bên nhụy hoa", url: "https://images.unsplash.com/photo-1452570053594-1b985d6ea890?auto=format&fit=crop&w=800&q=80" },
    { name: "Chim đại bàng sải cánh trên trời", url: "https://images.unsplash.com/photo-1611689342806-0863700ce1e4?auto=format&fit=crop&w=800&q=80" },
    { name: "Đàn hồng hạc bên mặt hồ", url: "https://images.unsplash.com/photo-1497206365907-f5e630693df0?auto=format&fit=crop&w=800&q=80" },
    { name: "Chú cáo đỏ giữa rừng thu", url: "https://images.unsplash.com/photo-1474511320723-9a56873867b5?auto=format&fit=crop&w=800&q=80" },
    { name: "Chim cú mèo trên cành cây", url: "https://images.unsplash.com/photo-1543549790-8b5f4a028cfb?auto=format&fit=crop&w=800&q=80" }
  ],
  people: [
    { name: "Khoảnh khắc yên bình bên bờ biển", url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80" },
    { name: "Người lữ khách trên đỉnh đồi", url: "https://images.unsplash.com/photo-1501555088652-021faa106b9b?auto=format&fit=crop&w=800&q=80" },
    { name: "Khoảnh khắc dạo bước phố cổ", url: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80" },
    { name: "Nụ cười rạng rỡ bên khung cửa", url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80" },
    { name: "Nhóm bạn bên ánh lửa trại", url: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=800&q=80" }
  ],
  space: [
    { name: "Dải Ngân Hà trên bầu trời đêm", url: "https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?auto=format&fit=crop&w=800&q=80" },
    { name: "Đêm đầy sao trên sa mạc", url: "https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&w=800&q=80" },
    { name: "Cực quang xanh lục giữa đêm", url: "https://images.unsplash.com/photo-1483347756197-71ef80e95f73?auto=format&fit=crop&w=800&q=80" },
    { name: "Tinh vân rực rỡ trong vũ trụ", url: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=800&q=80" },
    { name: "Mặt trăng tròn giữa nền trời tối", url: "https://images.unsplash.com/photo-1532693322450-2cb5c511067d?auto=format&fit=crop&w=800&q=80" }
  ],
  art: [
    { name: "Bảng màu và cọ vẽ nghệ thuật", url: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=800&q=80" },
    { name: "Kiến trúc mái vòm ánh sáng", url: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80" },
    { name: "Tác phẩm sơn dầu trừu tượng", url: "https://images.unsplash.com/photo-1541961017774-22349e4a1262?auto=format&fit=crop&w=800&q=80" },
    { name: "Không gian triển lãm nghệ thuật", url: "https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=800&q=80" },
    { name: "Cầu thang xoắn ốc cổ điển", url: "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=800&q=80" }
  ],
  food: [
    { name: "Bàn tiệc ẩm thực đầy màu sắc", url: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80" },
    { name: "Tách cà phê latte buổi sáng", url: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80" },
    { name: "Bánh ngọt và trái cây tươi", url: "https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=800&q=80" },
    { name: "Món mì nóng hổi hấp dẫn", url: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80" },
    { name: "Bánh mì nướng giòn rụm", url: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80" }
  ],
  culture: [
    { name: "Vịnh Hạ Long và thuyền truyền thống", url: "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=800&q=80" },
    { name: "Phố cổ đèn lồng rực rỡ", url: "https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=800&q=80" },
    { name: "Ngôi chùa cổ kính yên bình", url: "https://images.unsplash.com/photo-1545569341-9eb8b30979d9?auto=format&fit=crop&w=800&q=80" },
    { name: "Lễ hội thả đèn trời lung linh", url: "https://images.unsplash.com/photo-1514222134-b57cbb8ce073?auto=format&fit=crop&w=800&q=80" },
    { name: "Nghệ thuật gốm sứ thủ công", url: "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=800&q=80" }
  ],
  tech: [
    { name: "Bo mạch điện tử và vi xử lý", url: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80" },
    { name: "Máy ảnh và ống kính chuyên nghiệp", url: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80" },
    { name: "Góc làm việc laptop tối giản", url: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80" },
    { name: "Bàn phím cơ và thiết bị số", url: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80" },
    { name: "Ống kính máy ảnh cận cảnh", url: "https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=800&q=80" }
  ]
};

function generateCommunityPhotos() {
  const list = [...DEFAULT_PHOTOS];
  DEFAULT_COMMUNITIES.forEach((comm) => {
    const items = CURATED_TOPIC_PHOTOS[comm.id] || [];
    items.forEach((item, idx) => {
      list.push({
        id: `curated-${comm.id}-${idx + 1}`,
        name: item.name,
        topic: comm.id,
        url: item.url,
        fallbackUrl: comm.fallbackUrl || SAMPLE_IMAGES.natureMountain,
        meta: `Ảnh thực tế • ${comm.name}`,
        author: AUTHORS[(idx + comm.id.length) % AUTHORS.length],
        likes: ((idx + 1) * 9) % 45 + 5,
        liked: false,
        isUserUpload: false
      });
    });
  });
  return list;
}

const CREATIVE_TIPS = [
  {
    tag: "Bố cục",
    title: "Quy tắc 1/3 (Rule of Thirds)",
    desc: "Đặt chủ thể tại các giao điểm của lưới 3×3 thay vì chính giữa để bức ảnh có chiều sâu và tự nhiên hơn.",
    expert: "Chuyên gia: Nguyễn Hoàng — Nhiếp ảnh gia phong cảnh",
    image: "https://images.unsplash.com/photo-1565199953730-2ea3b119ae22?auto=format&fit=crop&w=800&q=80",
    fallbackUrl: SAMPLE_IMAGES.natureMountain,
    steps: [
      "Bật lưới 3×3 (Grid) trong phần Cài đặt của máy ảnh hoặc điện thoại.",
      "Đặt đường chân trời nằm dọc theo đường ngang 1/3 trên hoặc 1/3 dưới (tránh chia đôi khung hình).",
      "Đặt chủ thể chính (người, cây, ngọn núi) vào 1 trong 4 giao điểm vàng của lưới.",
      "Chừa khoảng trống phía trước hướng nhìn hoặc hướng di chuyển của chủ thể."
    ]
  },
  {
    tag: "Tiền cảnh & Hậu cảnh",
    title: "Tạo lớp chiều sâu cho khung hình",
    desc: "Đặt một cành lá, bông hoa hoặc vật thể mờ ở tiền cảnh và giữ hậu cảnh thoáng để làm nổi bật chủ thể chính.",
    expert: "Chuyên gia: Trần Lan — Nhiếp ảnh chân dung",
    image: "https://images.unsplash.com/photo-1544507888-56d73eb6046e?auto=format&fit=crop&w=800&q=80",
    fallbackUrl: SAMPLE_IMAGES.peoplePortrait,
    steps: [
      "Tìm một chi tiết gần ống kính (cành lá, khung cửa, bông hoa) làm tiền cảnh.",
      "Hạ thấp góc máy hoặc tiến sát vào tiền cảnh để tạo hiệu ứng mờ tự nhiên (bokeh).",
      "Chọn hậu cảnh đơn giản, ít chi tiết rối hoặc có màu sắc tương phản với chủ thể.",
      "Chạm lấy nét chính xác vào chủ thể ở giữa (trung cảnh) rồi bấm chụp."
    ]
  },
  {
    tag: "Cách chụp",
    title: "Tận dụng giờ vàng (Golden Hour)",
    desc: "Chụp vào 30 phút sau bình minh hoặc trước hoàng hôn để có ánh sáng mềm, ấm áp và bóng đổ dịu mắt.",
    expert: "Chuyên gia: Lê Minh — Đạo diễn hình ảnh",
    image: "https://images.unsplash.com/photo-1494806465803-34e97e0ec1c0?auto=format&fit=crop&w=800&q=80",
    fallbackUrl: SAMPLE_IMAGES.natureMountain,
    steps: [
      "Canh thời điểm khoảng 5:30–6:15 sáng hoặc 17:00–17:45 chiều khi mặt trời ở góc thấp.",
      "Đặt chủ thể ngược sáng nhẹ để tạo viền sáng (rim light) ấm áp quanh tóc hoặc lá cây.",
      "Giữ cân bằng trắng (White Balance) ở chế độ Daylight hoặc Cloudy để giữ sắc vàng tự nhiên.",
      "Chụp thử nhiều góc nghiêng khác nhau để bắt được tia nắng đẹp nhất."
    ]
  },
  {
    tag: "Tips điện thoại",
    title: "Khóa nét & giảm sáng nhẹ (AE/AF Lock)",
    desc: "Chạm giữ vào chủ thể trên màn hình điện thoại để khóa nét, sau đó kéo thanh sáng xuống nhẹ để giữ chi tiết bầu trời.",
    expert: "Chuyên gia: Phạm Tuấn — Mobile Photography",
    image: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80",
    fallbackUrl: SAMPLE_IMAGES.spaceGalaxy,
    steps: [
      "Lau sạch mặt kính camera điện thoại trước khi chụp để ảnh không bị lóa mờ.",
      "Chạm và giữ 2 giây vào vùng chủ thể cho đến khi hiện thông báo Khóa AE/AF.",
      "Kéo biểu tượng mặt trời xuống nhẹ (khoảng -0.3 đến -0.7 EV) để màu sắc đậm đà hơn.",
      "Giữ chắc tay hoặc tựa vào điểm cố định trong 1 giây sau khi bấm chụp."
    ]
  }
];

function loadDatabase() {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) {
      return {
        communities: structuredClone(DEFAULT_COMMUNITIES),
        photos: generateCommunityPhotos()
      };
    }
    const parsed = JSON.parse(raw);
    return {
      communities: Array.isArray(parsed.communities) ? parsed.communities : structuredClone(DEFAULT_COMMUNITIES),
      photos: Array.isArray(parsed.photos) ? parsed.photos : generateCommunityPhotos(),
      favoriteFolders: Array.isArray(parsed.favoriteFolders) ? parsed.favoriteFolders : [],
      favoriteActivities: Array.isArray(parsed.favoriteActivities) ? parsed.favoriteActivities : []
    };
  } catch {
    return {
      communities: structuredClone(DEFAULT_COMMUNITIES),
      photos: generateCommunityPhotos(),
      favoriteFolders: [],
      favoriteActivities: []
    };
  }
}

const localDb = loadDatabase();
let communities = localDb.communities;
let photos = localDb.photos;
let favoriteFolders = localDb.favoriteFolders || [];
let favoriteActivities = localDb.favoriteActivities || [];
let activeFavoriteFolderId = "all-liked";

function saveDatabase() {
  try {
    localStorage.setItem(
      DB_STORAGE_KEY,
      JSON.stringify({
        updatedAt: new Date().toISOString(),
        communities,
        photos,
        favoriteFolders,
        favoriteActivities
      })
    );
  } catch {
    // Bỏ qua nếu bộ nhớ trình duyệt đầy
  }
}

let activeTopic = "all";
let currentBookIndex = 0;
let visibleCount = PAGE_SIZE;
let bookFlipTimer = null;

const articleModal = document.getElementById("articleModal");
const articleCloseBtn = document.getElementById("articleCloseBtn");
const articleImg = document.getElementById("articleImg");
const articleTag = document.getElementById("articleTag");
const articleTitle = document.getElementById("articleTitle");
const articleExpert = document.getElementById("articleExpert");
const articleIntro = document.getElementById("articleIntro");
const articleSteps = document.getElementById("articleSteps");

function openArticleModal(tip) {
  articleImg.src = tip.image;
  articleImg.alt = tip.title;
  articleImg.onerror = () => {
    articleImg.onerror = null;
    articleImg.src = tip.fallbackUrl;
  };
  articleTag.textContent = tip.tag;
  articleTitle.textContent = tip.title;
  articleExpert.textContent = tip.expert;
  articleIntro.textContent = tip.desc;
  articleSteps.innerHTML = tip.steps.map((step) => `<li>${step}</li>`).join("");
  articleModal.classList.remove("hidden");
}

articleCloseBtn.addEventListener("click", () => {
  articleModal.classList.add("hidden");
});
articleModal.addEventListener("click", (e) => {
  if (e.target === articleModal) articleModal.classList.add("hidden");
});

function renderCreativeSection() {
  creativeGrid.innerHTML = "";
  CREATIVE_TIPS.forEach((tip) => {
    const card = document.createElement("article");
    card.className = "creative-card";

    const img = document.createElement("img");
    img.className = "creative-thumb";
    img.src = tip.image;
    img.alt = tip.title;
    img.loading = "lazy";
    img.onerror = () => {
      img.onerror = null;
      img.src = tip.fallbackUrl;
    };

    const body = document.createElement("div");
    body.className = "creative-card-body";
    body.innerHTML = `
      <span class="creative-tag">${tip.tag}</span>
      <h3>${tip.title}</h3>
      <p>${tip.desc}</p>
      <div class="creative-expert">${tip.expert}</div>
      <button type="button" class="btn btn-secondary btn-sm" style="margin-top: 6px;">
        Đọc hướng dẫn chi tiết
      </button>
    `;

    body.querySelector("button").addEventListener("click", () => openArticleModal(tip));

    card.appendChild(img);
    card.appendChild(body);
    creativeGrid.appendChild(card);
  });
}

function getTopicLabel(topicId) {
  if (topicId === "all") return "Tất cả chủ đề";
  const found = communities.find((c) => c.id === topicId);
  return found ? `${found.icon} ${found.name}` : TOPIC_LABELS[topicId] || topicId;
}

function renderTopicControls() {
  topicBar.innerHTML = "";
  const allBtn = document.createElement("button");
  allBtn.type = "button";
  allBtn.className = `topic-chip ${activeTopic === "all" ? "active" : ""}`;
  allBtn.dataset.topic = "all";
  allBtn.textContent = "Tất cả chủ đề";
  allBtn.addEventListener("click", () => setActiveTopic("all"));
  topicBar.appendChild(allBtn);

  const prevSelected = uploadTopicSelect.value;
  uploadTopicSelect.innerHTML = "";

  communities.forEach((c) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = `topic-chip ${activeTopic === c.id ? "active" : ""}`;
    chip.dataset.topic = c.id;
    chip.textContent = `${c.icon} ${c.name}`;
    chip.addEventListener("click", () => setActiveTopic(c.id));
    topicBar.appendChild(chip);

    const opt = document.createElement("option");
    opt.value = c.id;
    opt.textContent = `${c.icon} Chủ đề: ${c.name}`;
    uploadTopicSelect.appendChild(opt);
  });

  if (communities.some((c) => c.id === prevSelected)) {
    uploadTopicSelect.value = prevSelected;
  }
}

function renderBookPage() {
  if (communities.length === 0) return;
  if (currentBookIndex >= communities.length) currentBookIndex = 0;
  if (currentBookIndex < 0) currentBookIndex = communities.length - 1;

  const page = communities[currentBookIndex];
  bookPageCard.classList.add("flipping");
  clearTimeout(bookFlipTimer);

  bookFlipTimer = setTimeout(() => {
    bookPageImg.src = page.coverUrl || SAMPLE_IMAGES.natureMountain;
    bookPageImg.alt = page.name;
    bookPageImg.onerror = () => {
      bookPageImg.onerror = null;
      bookPageImg.src = page.fallbackUrl || SAMPLE_IMAGES.natureMountain;
    };
    bookPageBadge.textContent = `${page.icon} Chủ đề ${currentBookIndex + 1}`;
    bookPageTitle.textContent = page.name;
    bookPageLead.textContent = page.lead || page.desc;
    if (bookPageIndicator) {
      bookPageIndicator.textContent = `Trang ${currentBookIndex + 1} / ${communities.length}`;
    }
    document.querySelectorAll(".hero-tab").forEach((tab) => {
      tab.classList.toggle("active", Number(tab.dataset.bookIndex) === currentBookIndex);
    });
    bookPageCard.classList.remove("flipping");
  }, 120);
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function renderCommunities() {
  communitiesGrid.innerHTML = "";

  communities.forEach((c) => {
    const card = document.createElement("article");
    card.className = "community-card";

    card.innerHTML = `
      <div>
        <div class="community-top">
          <div class="community-icon" aria-hidden="true">${c.icon}</div>
          <div>
            <h3 class="community-title">${c.name}</h3>
            <p class="community-members">${c.members.toLocaleString("vi-VN")} thành viên</p>
          </div>
        </div>
        <p class="community-desc" style="margin-top: 10px;">${c.desc}</p>
      </div>
      <div class="community-actions">
        <button type="button" class="btn ${c.joined ? "btn-secondary" : "btn-primary"}" data-join-id="${c.id}">
          ${c.joined ? "✓ Đã tham gia" : "Tham gia"}
        </button>
        <button type="button" class="btn btn-secondary" data-filter-id="${c.id}">
          Xem ảnh
        </button>
      </div>
    `;

    const joinBtn = card.querySelector(`[data-join-id="${c.id}"]`);
    joinBtn.addEventListener("click", () => {
      c.joined = !c.joined;
      c.members += c.joined ? 1 : -1;
      saveDatabase();
      renderCommunities();
    });

    const filterBtn = card.querySelector(`[data-filter-id="${c.id}"]`);
    filterBtn.addEventListener("click", () => {
      setActiveTopic(c.id);
      switchTab("explore");
    });

    communitiesGrid.appendChild(card);
  });
}

function setActiveTopic(topic) {
  activeTopic = topic;
  visibleCount = PAGE_SIZE;
  document.querySelectorAll(".topic-chip").forEach((chip) => {
    chip.classList.toggle("active", chip.dataset.topic === topic);
  });
  activeTopicLabelEl.textContent = getTopicLabel(topic);
  renderGallery();
}

function handleFiles(fileList) {
  const files = Array.from(fileList).filter((file) =>
    file.type.startsWith("image/")
  );
  if (files.length === 0) return;

  const chosenTopic = uploadTopicSelect.value;

  files.forEach((file) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target.result;
      const id = `user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      const photo = {
        id,
        name: file.name,
        topic: chosenTopic,
        url: dataUrl,
        fallbackUrl: SAMPLE_IMAGES.natureMountain,
        meta: formatBytes(file.size),
        author: "Bạn",
        likes: 0,
        liked: false,
        isUserUpload: true
      };

      photos.unshift(photo);
      saveDatabase();
      setActiveTopic(chosenTopic);
      switchTab("explore");

      const img = new Image();
      img.onload = () => {
        photo.meta = `${formatBytes(file.size)} • ${img.naturalWidth} × ${img.naturalHeight}`;
        saveDatabase();
        const metaEl = document.querySelector(`[data-meta-id="${id}"]`);
        if (metaEl) metaEl.textContent = photo.meta;
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

function renderGallery() {
  galleryGrid.innerHTML = "";

  const filtered = activeTopic === "all"
    ? photos
    : photos.filter((p) => p.topic === activeTopic);

  const hasUserUploads = photos.some((p) => p.isUserUpload);
  clearUserPhotosBtn.classList.toggle("hidden", !hasUserUploads);

  photoCountEl.textContent = `${filtered.length} ảnh`;

  const visiblePhotos = filtered.slice(0, visibleCount);
  loadMoreBtn.classList.toggle("hidden", filtered.length <= visibleCount);

  if (visiblePhotos.length === 0) {
    const emptyEl = document.createElement("div");
    emptyEl.className = "empty-gallery-state";
    emptyEl.innerHTML = `<p>Chưa có ảnh nào trong chủ đề này. Hãy là người đầu tiên đăng ảnh!</p>`;
    galleryGrid.appendChild(emptyEl);
    return;
  }

  visiblePhotos.forEach((photo) => {
    const card = document.createElement("article");
    card.className = "photo-card";

    const thumbWrap = document.createElement("div");
    thumbWrap.className = "photo-thumb-wrap";
    thumbWrap.addEventListener("click", () => openLightbox(photo));

    const img = document.createElement("img");
    img.src = photo.url;
    img.alt = photo.name;
    img.loading = "lazy";
    if (photo.fallbackUrl) {
      img.onerror = () => {
        img.onerror = null;
        img.src = photo.fallbackUrl;
      };
    }

    const badge = document.createElement("span");
    badge.className = "photo-topic-badge";
    badge.textContent = getTopicLabel(photo.topic);

    thumbWrap.appendChild(img);
    thumbWrap.appendChild(badge);

    if (photo.isUserUpload) {
      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "photo-remove";
      removeBtn.setAttribute("aria-label", `Xóa ${photo.name}`);
      removeBtn.innerHTML = "&times;";
      removeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        removePhoto(photo.id);
      });
      thumbWrap.appendChild(removeBtn);
    }

    const info = document.createElement("div");
    info.className = "photo-info";

    const nameEl = document.createElement("p");
    nameEl.className = "photo-name";
    nameEl.title = photo.name;
    nameEl.textContent = photo.name;

    const metaEl = document.createElement("p");
    metaEl.className = "photo-meta";
    metaEl.setAttribute("data-meta-id", photo.id);
    metaEl.textContent = photo.meta;

    const footer = document.createElement("div");
    footer.className = "photo-footer";

    const authorTag = document.createElement("span");
    authorTag.className = "author-tag";
    authorTag.textContent = `Bởi ${photo.author}`;
    footer.appendChild(authorTag);

    const actionsBar = document.createElement("div");
    actionsBar.className = "photo-actions-bar";

    const likeBtn = document.createElement("button");
    likeBtn.type = "button";
    likeBtn.className = `action-chip ${photo.liked ? "liked" : ""}`;
    likeBtn.title = "Thích ảnh";
    likeBtn.textContent = `${photo.liked ? "♥" : "♡"} ${photo.likes || 0}`;
    likeBtn.addEventListener("click", () => {
      photo.liked = !photo.liked;
      photo.likes = (photo.likes || 0) + (photo.liked ? 1 : -1);
      recordFavoriteActivity(
        photo.liked
          ? `Đã thích ảnh "${photo.name}"`
          : `Đã bỏ thích ảnh "${photo.name}"`
      );
      saveDatabase();
      renderGallery();
      renderFavoritesView();
    });

    const commentsArr = Array.isArray(photo.comments) ? photo.comments : [];
    const commentBtn = document.createElement("button");
    commentBtn.type = "button";
    commentBtn.className = "action-chip";
    commentBtn.title = "Bình luận";
    commentBtn.textContent = `💬 ${commentsArr.length}`;
    commentBtn.addEventListener("click", () => openLightbox(photo, true));

    const repostBtn = document.createElement("button");
    repostBtn.type = "button";
    repostBtn.className = `action-chip ${photo.reposted ? "reposted" : ""}`;
    repostBtn.title = "Đăng lại";
    repostBtn.textContent = `🔁 ${photo.reposts || 0}`;
    repostBtn.addEventListener("click", () => {
      photo.reposted = !photo.reposted;
      photo.reposts = (photo.reposts || 0) + (photo.reposted ? 1 : -1);
      saveDatabase();
      renderGallery();
      showToast(photo.reposted ? `Đã đăng lại "${photo.name}"` : "Đã hủy đăng lại");
    });

    const shareBtn = document.createElement("button");
    shareBtn.type = "button";
    shareBtn.className = "action-chip";
    shareBtn.title = "Chia sẻ";
    shareBtn.textContent = `↗ ${photo.shares || 0}`;
    shareBtn.addEventListener("click", () => {
      photo.shares = (photo.shares || 0) + 1;
      saveDatabase();
      renderGallery();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(window.location.href).catch(() => { });
      }
      showToast(`Đã sao chép liên kết chia sẻ "${photo.name}"!`);
    });

    actionsBar.appendChild(likeBtn);
    actionsBar.appendChild(commentBtn);
    actionsBar.appendChild(repostBtn);
    actionsBar.appendChild(shareBtn);

    info.appendChild(nameEl);
    info.appendChild(metaEl);
    info.appendChild(footer);
    info.appendChild(actionsBar);

    card.appendChild(thumbWrap);
    card.appendChild(info);
    galleryGrid.appendChild(card);
  });
}

function removePhoto(id) {
  photos = photos.filter((p) => p.id !== id);
  saveDatabase();
  renderGallery();
}

function clearUserPhotos() {
  photos = photos.filter((p) => !p.isUserUpload);
  saveDatabase();
  renderGallery();
}

document.getElementById("exportDbBtn").addEventListener("click", () => {
  const payload = {
    appName: "PhotoConnect",
    exportedAt: new Date().toISOString(),
    communities,
    photos
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "photoconnect-db.json";
  a.click();
  URL.revokeObjectURL(url);
});

const toastEl = document.getElementById("toast");
let toastTimer = null;

function showToast(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.add("hidden");
  }, 2400);
}

const lightboxCommentsList = document.getElementById("lightboxCommentsList");
const lightboxCommentForm = document.getElementById("lightboxCommentForm");
const lightboxCommentInput = document.getElementById("lightboxCommentInput");
let activeLightboxPhoto = null;

function renderLightboxComments(photo) {
  if (!lightboxCommentsList) return;
  const list = Array.isArray(photo.comments) ? photo.comments : [];
  lightboxCommentsList.innerHTML = "";
  if (list.length === 0) {
    lightboxCommentsList.innerHTML = `<li class="lightbox-comment-empty">Chưa có bình luận nào. Hãy là người đầu tiên!</li>`;
    return;
  }
  list.forEach((c) => {
    const li = document.createElement("li");
    li.className = "lightbox-comment-item";
    li.innerHTML = `<strong>${c.author}</strong> <span>${c.text}</span>`;
    lightboxCommentsList.appendChild(li);
  });
}

if (lightboxCommentForm) {
  lightboxCommentForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!activeLightboxPhoto) return;
    const text = lightboxCommentInput.value.trim();
    if (!text) return;
    if (!Array.isArray(activeLightboxPhoto.comments)) {
      activeLightboxPhoto.comments = [];
    }
    activeLightboxPhoto.comments.push({
      author: "Bạn",
      text,
      time: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
    });
    saveDatabase();
    renderLightboxComments(activeLightboxPhoto);
    renderGallery();
    lightboxCommentInput.value = "";
    showToast("Đã gửi bình luận!");
  });
}

function openLightbox(photo, focusComment = false) {
  activeLightboxPhoto = photo;
  lightboxImg.src = photo.url;
  lightboxImg.alt = photo.name;
  lightboxImg.onerror = () => {
    lightboxImg.onerror = null;
    lightboxImg.src = photo.fallbackUrl || SAMPLE_IMAGES.natureMountain;
  };
  lightboxTitle.textContent = photo.name;
  lightboxCaption.textContent = `${getTopicLabel(photo.topic)} • ${photo.meta} • Đăng bởi ${photo.author}`;
  renderLightboxComments(photo);
  lightbox.classList.remove("hidden");
  if (focusComment && lightboxCommentInput) {
    setTimeout(() => lightboxCommentInput.focus(), 50);
  }
}

function closeLightbox() {
  lightbox.classList.add("hidden");
  lightboxImg.src = "";
}

// Event Listeners
fileInput.addEventListener("change", (e) => {
  handleFiles(e.target.files);
  e.target.value = "";
});

cameraInput.addEventListener("change", (e) => {
  handleFiles(e.target.files);
  e.target.value = "";
});

dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("drag-over");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("drag-over");
});

dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("drag-over");
  handleFiles(e.dataTransfer.files);
});

if (prevPageBtn) {
  prevPageBtn.addEventListener("click", () => {
    currentBookIndex -= 1;
    renderBookPage();
  });
}

if (nextPageBtn) {
  nextPageBtn.addEventListener("click", () => {
    currentBookIndex += 1;
    renderBookPage();
  });
}

document.querySelectorAll(".hero-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    currentBookIndex = Number(tab.dataset.bookIndex) || 0;
    renderBookPage();
  });
});

const sideCreativeCard = document.getElementById("sideCreativeCard");
if (sideCreativeCard) {
  sideCreativeCard.addEventListener("click", () => switchTab("creative"));
}

const sideFavoriteCard = document.getElementById("sideFavoriteCard");
if (sideFavoriteCard) {
  sideFavoriteCard.addEventListener("click", () => switchTab("favorite"));
}

bookViewTopicBtn.addEventListener("click", () => {
  const page = communities[currentBookIndex];
  if (page) {
    setActiveTopic(page.id);
    document.getElementById("gallerySection").scrollIntoView({ behavior: "smooth" });
  }
});

bookUploadTopicBtn.addEventListener("click", () => {
  const page = communities[currentBookIndex];
  if (page) {
    uploadTopicSelect.value = page.id;
    switchTab("upload");
  }
});

toggleAddCommunityBtn.addEventListener("click", () => {
  addCommunityForm.classList.toggle("hidden");
});

addCommunityForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const icon = newCommIcon.value.trim() || "📷";
  const name = newCommName.value.trim();
  const lead = newCommLead.value.trim();
  if (!name || !lead) return;

  const id = `custom-${Date.now()}`;
  communities.push({
    id,
    icon,
    name,
    members: 1,
    joined: true,
    lead,
    desc: lead,
    coverUrl: SAMPLE_IMAGES.natureMountain,
    fallbackUrl: SAMPLE_IMAGES.natureMountain
  });

  saveDatabase();
  renderTopicControls();
  renderCommunities();
  currentBookIndex = communities.length - 1;
  renderBookPage();

  newCommName.value = "";
  newCommLead.value = "";
  addCommunityForm.classList.add("hidden");
});

function switchTab(tabName) {
  document.querySelectorAll(".tab-view").forEach((view) => {
    view.classList.toggle("hidden", view.id !== `view-${tabName}`);
  });
  navBtns.forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tabName);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

navBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    switchTab(btn.dataset.tab);
  });
});

document.getElementById("quickUploadBtn").addEventListener("click", () => {
  switchTab("upload");
});

const heroUploadBtn = document.getElementById("heroUploadBtn");
if (heroUploadBtn) {
  heroUploadBtn.addEventListener("click", () => switchTab("upload"));
}

const heroCommunityBtn = document.getElementById("heroCommunityBtn");
if (heroCommunityBtn) {
  heroCommunityBtn.addEventListener("click", () => switchTab("communities"));
}

clearUserPhotosBtn.addEventListener("click", clearUserPhotos);
lightboxClose.addEventListener("click", closeLightbox);
lightbox.addEventListener("click", (e) => {
  if (e.target === lightbox) closeLightbox();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (!lightbox.classList.contains("hidden")) {
      closeLightbox();
    }
    if (!articleModal.classList.contains("hidden")) {
      articleModal.classList.add("hidden");
    }
  }
});

loadMoreBtn.addEventListener("click", () => {
  visibleCount += PAGE_SIZE;
  renderGallery();
});

// ================= MỤC YÊU THÍCH =================
const toggleAddFolderBtn = document.getElementById("toggleAddFolderBtn");
const addFolderForm = document.getElementById("addFolderForm");
const newFolderIcon = document.getElementById("newFolderIcon");
const newFolderName = document.getElementById("newFolderName");
const favFoldersBar = document.getElementById("favFoldersBar");
const favPhotosGrid = document.getElementById("favPhotosGrid");
const leaderboardTopicSelect = document.getElementById("leaderboardTopicSelect");
const leaderboardList = document.getElementById("leaderboardList");
const favActivityList = document.getElementById("favActivityList");
const clearActivityBtn = document.getElementById("clearActivityBtn");

function recordFavoriteActivity(text) {
  const now = new Date();
  const time = now.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  favoriteActivities.unshift({
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    time,
    text
  });
  if (favoriteActivities.length > 50) {
    favoriteActivities = favoriteActivities.slice(0, 50);
  }
}

function addPhotoToFolder(photoId, folderId) {
  const folder = favoriteFolders.find((f) => f.id === folderId);
  const photo = photos.find((p) => p.id === photoId);
  if (!folder || !photo) return;
  if (!folder.photoIds.includes(photoId)) {
    folder.photoIds.push(photoId);
    recordFavoriteActivity(`Đã lưu "${photo.name}" vào thư mục "${folder.name}"`);
    saveDatabase();
    renderFavoritesView();
  }
}

function removePhotoFromFolder(photoId, folderId) {
  const folder = favoriteFolders.find((f) => f.id === folderId);
  const photo = photos.find((p) => p.id === photoId);
  if (!folder) return;
  folder.photoIds = folder.photoIds.filter((id) => id !== photoId);
  if (photo) {
    recordFavoriteActivity(`Đã gỡ "${photo.name}" khỏi thư mục "${folder.name}"`);
  }
  saveDatabase();
  renderFavoritesView();
}

function renderFavoritesFolders() {
  if (!favFoldersBar) return;
  favFoldersBar.innerHTML = "";

  const likedPhotos = photos.filter((p) => p.liked);
  const allBtn = document.createElement("button");
  allBtn.type = "button";
  allBtn.className = `topic-chip ${activeFavoriteFolderId === "all-liked" ? "active" : ""}`;
  allBtn.textContent = `❤️ Tất cả ảnh đã thích (${likedPhotos.length})`;
  allBtn.addEventListener("click", () => {
    activeFavoriteFolderId = "all-liked";
    renderFavoritesView();
  });
  favFoldersBar.appendChild(allBtn);

  favoriteFolders.forEach((folder) => {
    const validCount = folder.photoIds.filter((id) => photos.some((p) => p.id === id)).length;
    const wrap = document.createElement("div");
    wrap.className = "fav-folder-chip-wrap";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `topic-chip ${activeFavoriteFolderId === folder.id ? "active" : ""}`;
    btn.textContent = `${folder.icon} ${folder.name} (${validCount})`;
    btn.addEventListener("click", () => {
      activeFavoriteFolderId = folder.id;
      renderFavoritesView();
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "fav-folder-del";
    delBtn.title = `Xóa thư mục ${folder.name}`;
    delBtn.setAttribute("aria-label", `Xóa thư mục ${folder.name}`);
    delBtn.innerHTML = "&times;";
    delBtn.addEventListener("click", () => {
      favoriteFolders = favoriteFolders.filter((f) => f.id !== folder.id);
      if (activeFavoriteFolderId === folder.id) {
        activeFavoriteFolderId = "all-liked";
      }
      recordFavoriteActivity(`Đã xóa thư mục "${folder.name}"`);
      saveDatabase();
      renderFavoritesView();
    });

    wrap.appendChild(btn);
    wrap.appendChild(delBtn);
    favFoldersBar.appendChild(wrap);
  });
}

function renderFavoritesPhotos() {
  if (!favPhotosGrid) return;
  favPhotosGrid.innerHTML = "";

  let list = [];
  if (activeFavoriteFolderId === "all-liked") {
    list = photos.filter((p) => p.liked);
  } else {
    const folder = favoriteFolders.find((f) => f.id === activeFavoriteFolderId);
    if (folder) {
      list = folder.photoIds
        .map((id) => photos.find((p) => p.id === id))
        .filter(Boolean);
    }
  }

  if (list.length === 0) {
    const emptyEl = document.createElement("div");
    emptyEl.className = "empty-gallery-state";
    emptyEl.innerHTML =
      activeFavoriteFolderId === "all-liked"
        ? "<p>Bạn chưa thích bức ảnh nào. Hãy nhấn ♥ ở mục Khám phá để lưu ảnh yêu thích!</p>"
        : "<p>Thư mục này chưa có ảnh nào. Hãy thêm ảnh từ mục \"Tất cả ảnh đã thích\".</p>";
    favPhotosGrid.appendChild(emptyEl);
    return;
  }

  list.forEach((photo) => {
    const card = document.createElement("article");
    card.className = "photo-card";

    const thumbWrap = document.createElement("div");
    thumbWrap.className = "photo-thumb-wrap";
    thumbWrap.addEventListener("click", () => openLightbox(photo));

    const img = document.createElement("img");
    img.src = photo.url;
    img.alt = photo.name;
    img.loading = "lazy";
    if (photo.fallbackUrl) {
      img.onerror = () => {
        img.onerror = null;
        img.src = photo.fallbackUrl;
      };
    }

    const badge = document.createElement("span");
    badge.className = "photo-topic-badge";
    badge.textContent = getTopicLabel(photo.topic);

    thumbWrap.appendChild(img);
    thumbWrap.appendChild(badge);

    const info = document.createElement("div");
    info.className = "photo-info";

    const nameEl = document.createElement("p");
    nameEl.className = "photo-name";
    nameEl.textContent = photo.name;

    const folderActionWrap = document.createElement("div");
    folderActionWrap.className = "fav-card-actions";

    if (activeFavoriteFolderId === "all-liked" && favoriteFolders.length > 0) {
      const sel = document.createElement("select");
      sel.className = "topic-select fav-folder-select";
      sel.innerHTML = `<option value="">+ Lưu vào thư mục...</option>`;
      favoriteFolders.forEach((f) => {
        const opt = document.createElement("option");
        opt.value = f.id;
        opt.textContent = `${f.icon} ${f.name}`;
        sel.appendChild(opt);
      });
      sel.addEventListener("change", () => {
        if (sel.value) {
          addPhotoToFolder(photo.id, sel.value);
          sel.value = "";
        }
      });
      folderActionWrap.appendChild(sel);
    } else if (activeFavoriteFolderId !== "all-liked") {
      const rmBtn = document.createElement("button");
      rmBtn.type = "button";
      rmBtn.className = "btn btn-danger-outline btn-sm";
      rmBtn.textContent = "Gỡ khỏi thư mục";
      rmBtn.addEventListener("click", () => removePhotoFromFolder(photo.id, activeFavoriteFolderId));
      folderActionWrap.appendChild(rmBtn);
    }

    info.appendChild(nameEl);
    info.appendChild(folderActionWrap);
    card.appendChild(thumbWrap);
    card.appendChild(info);
    favPhotosGrid.appendChild(card);
  });
}

function renderLeaderboard() {
  if (!leaderboardTopicSelect || !leaderboardList) return;
  const prevVal = leaderboardTopicSelect.value || "all";
  leaderboardTopicSelect.innerHTML = `<option value="all">Tất cả chủ đề</option>`;
  communities.forEach((c) => {
    const opt = document.createElement("option");
    opt.value = c.id;
    opt.textContent = `${c.icon} ${c.name}`;
    leaderboardTopicSelect.appendChild(opt);
  });
  if (prevVal === "all" || communities.some((c) => c.id === prevVal)) {
    leaderboardTopicSelect.value = prevVal;
  }

  const chosenTopic = leaderboardTopicSelect.value;
  const ranked = (chosenTopic === "all" ? [...photos] : photos.filter((p) => p.topic === chosenTopic))
    .sort((a, b) => b.likes - a.likes)
    .slice(0, 8);

  leaderboardList.innerHTML = "";
  if (ranked.length === 0) {
    leaderboardList.innerHTML = `<p class="fav-empty-note">Chưa có ảnh nào trong chủ đề này.</p>`;
    return;
  }

  ranked.forEach((photo, idx) => {
    const item = document.createElement("div");
    item.className = "leaderboard-item";
    item.addEventListener("click", () => openLightbox(photo));

    const rankBadge = document.createElement("span");
    rankBadge.className = `rank-badge rank-${idx + 1}`;
    rankBadge.textContent = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`;

    const thumb = document.createElement("img");
    thumb.src = photo.url;
    thumb.alt = photo.name;
    thumb.className = "leaderboard-thumb";
    if (photo.fallbackUrl) {
      thumb.onerror = () => {
        thumb.onerror = null;
        thumb.src = photo.fallbackUrl;
      };
    }

    const meta = document.createElement("div");
    meta.className = "leaderboard-meta";
    meta.innerHTML = `
      <strong>${photo.name}</strong>
      <span>${getTopicLabel(photo.topic)} • Bởi ${photo.author}</span>
    `;

    const likes = document.createElement("span");
    likes.className = "leaderboard-likes";
    likes.textContent = `♥ ${photo.likes}`;

    item.appendChild(rankBadge);
    item.appendChild(thumb);
    item.appendChild(meta);
    item.appendChild(likes);
    leaderboardList.appendChild(item);
  });
}

function renderFavoriteActivity() {
  if (!favActivityList) return;
  favActivityList.innerHTML = "";
  if (favoriteActivities.length === 0) {
    favActivityList.innerHTML = `<li class="fav-empty-note">Chưa có hoạt động tương tác nào được ghi lại.</li>`;
    return;
  }

  favoriteActivities.slice(0, 20).forEach((act) => {
    const li = document.createElement("li");
    li.className = "fav-activity-item";
    li.innerHTML = `<span class="fav-act-time">${act.time}</span><span class="fav-act-text">${act.text}</span>`;
    favActivityList.appendChild(li);
  });
}

function renderFavoritesView() {
  renderFavoritesFolders();
  renderFavoritesPhotos();
  renderLeaderboard();
  renderFavoriteActivity();
}

if (toggleAddFolderBtn && addFolderForm) {
  toggleAddFolderBtn.addEventListener("click", () => {
    addFolderForm.classList.toggle("hidden");
  });

  addFolderForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const icon = newFolderIcon.value.trim() || "⭐";
    const name = newFolderName.value.trim();
    if (!name) return;

    const id = `folder-${Date.now()}`;
    favoriteFolders.push({ id, icon, name, photoIds: [] });
    activeFavoriteFolderId = id;
    recordFavoriteActivity(`Đã tạo thư mục mới "${name}"`);
    saveDatabase();
    renderFavoritesView();

    newFolderName.value = "";
    addFolderForm.classList.add("hidden");
  });
}

if (leaderboardTopicSelect) {
  leaderboardTopicSelect.addEventListener("change", renderLeaderboard);
}

if (clearActivityBtn) {
  clearActivityBtn.addEventListener("click", () => {
    favoriteActivities = [];
    saveDatabase();
    renderFavoriteActivity();
  });
}

// Khởi tạo ban đầu
renderTopicControls();
renderBookPage();
renderCommunities();
renderCreativeSection();
renderGallery();
renderFavoritesView();
