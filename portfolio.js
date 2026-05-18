import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getFirestore, collection, getDocs, query, orderBy } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyC88RkSx-KPIehowlE99CPb22q9g9k0BGE",
    authDomain: "portofolio-dc015.firebaseapp.com",
    projectId: "portofolio-dc015",
    storageBucket: "portofolio-dc015.firebasestorage.app",
    messagingSenderId: "1090843215171",
    appId: "1:1090843215171:web:082c489b12eafdb25a1bf6",
    measurementId: "G-PGCR06HYK3"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Dinamik stiller
const style = document.createElement('style');
style.textContent = `
    .brutal-modal-media { max-height: 55vh; }
    .carousel-control-prev-icon, .carousel-control-next-icon { background-color: var(--black) !important; border: 2px solid white; border-radius: 50%; padding: 20px; }
    
    /* YENİ: Ön izleme kartlarındaki medya alanına sabit yükseklik ve hizalama ekle */
    .brutal-card-img { 
        height: 250px; /* Kart görsel alanının yüksekliği */
        overflow: hidden; 
        display: flex; 
        align-items: center; 
        justify-content: center; 
        background-color: var(--black); /* Boşluklar siyah kalsın */
    }
`;
document.head.appendChild(style);

async function loadPortfolio() {
    const container = document.getElementById('projects-container');
    const modalsContainer = document.getElementById('modals-container');

    if (!container || !modalsContainer) return;
    
    try {
        const q = query(collection(db, "projects"), orderBy("createdAt", "desc"));
        const snapshot = await getDocs(q);
        
        container.innerHTML = ''; 
        modalsContainer.innerHTML = '';

        if(snapshot.empty) {
            container.innerHTML = '<div class="col-12 text-center py-5"><h3 class="fw-bold">Henüz proje eklenmemiş.</h3></div>';
            return;
        }

        snapshot.forEach(docSnap => {
            const project = docSnap.data();
            const id = docSnap.id;

            // Medya linklerini topla (Ana kutu + Galeri kutusu)
            const safeMediaUrl = project.mediaUrl || '';
            const allMedia = [safeMediaUrl, ...(project.galleryUrls || [])].filter(Boolean); 

            // 1. DIŞARIDAKİ KART İÇİN KAPAK FOTOĞRAFI OLUŞTURMA
            let cardMediaHTML = '';
            if (allMedia.length > 0) {
                // Herhangi bir kutuda link varsa, İLK LİNKİ kapak fotoğrafı yap
                const firstMedia = allMedia[0];
                const isFirstVideo = firstMedia.toLowerCase().endsWith('.mp4');

                // GÜNCELLEME: Sığdırma işlemi (contain) ve yükseklik ayarı
                if(isFirstVideo) {
                    cardMediaHTML = `<video class="img-fluid" style="object-fit: contain; height: 100%; width: 100%;" autoplay loop muted playsinline><source src="${firstMedia}" type="video/mp4"></video>`;
                } else {
                    cardMediaHTML = `<img src="${firstMedia}" class="img-fluid" style="object-fit: contain; height: 100%; width: 100%;" alt="${project.title}">`;
                }
            } else {
                // Hiçbir kutuya link girilmemişse sadece boş siyah kutu göster
                cardMediaHTML = `<div class="w-100 h-100 bg-dark"></div>`;
            }

            // 2. MODAL İÇİN GALERİ OLUŞTURMA (Değişiklik yok)
            let modalMediaHTML = '';

            if (allMedia.length > 1) {
                let indicators = '';
                let inner = '';
                
                allMedia.forEach((url, index) => {
                    const isVid = url.toLowerCase().endsWith('.mp4');
                    const activeClass = index === 0 ? 'active' : '';
                    
                    indicators += `<button type="button" data-bs-target="#carousel-${id}" data-bs-slide-to="${index}" class="${activeClass}" aria-label="Slide ${index+1}"></button>`;
                    
                    let itemContent = isVid 
                        ? `<video class="img-fluid" style="object-fit: contain; max-height: 55vh; width: 100%;" autoplay loop muted playsinline><source src="${url}" type="video/mp4"></video>`
                        : `<img src="${url}" class="img-fluid" style="object-fit: contain; max-height: 55vh; width: 100%; margin: 0 auto;" alt="Gallery">`;

                    inner += `
                    <div class="carousel-item ${activeClass} h-100">
                        <div class="d-flex align-items-center justify-content-center h-100 w-100 bg-dark">
                            ${itemContent}
                        </div>
                    </div>`;
                });

                modalMediaHTML = `
                <div id="carousel-${id}" class="carousel slide h-100 w-100" data-bs-ride="carousel">
                    <div class="carousel-indicators">${indicators}</div>
                    <div class="carousel-inner h-100">${inner}</div>
                    <button class="carousel-control-prev" type="button" data-bs-target="#carousel-${id}" data-bs-slide="prev">
                        <span class="carousel-control-prev-icon" aria-hidden="true"></span>
                        <span class="visually-hidden">Önceki</span>
                    </button>
                    <button class="carousel-control-next" type="button" data-bs-target="#carousel-${id}" data-bs-slide="next">
                        <span class="carousel-control-next-icon" aria-hidden="true"></span>
                        <span class="visually-hidden">Sonraki</span>
                    </button>
                </div>`;
            } else if (allMedia.length === 1) {
                const singleUrl = allMedia[0];
                const isVid = singleUrl.toLowerCase().endsWith('.mp4');
                modalMediaHTML = isVid 
                    ? `<video class="img-fluid" style="object-fit: contain; max-height: 100%; width: 100%; height: auto;" autoplay loop muted playsinline><source src="${singleUrl}" type="video/mp4"></video>`
                    : `<img src="${singleUrl}" class="img-fluid" style="object-fit: contain; max-height: 100%; width: 100%; height: auto;" alt="${project.title}">`;
            } else {
                modalMediaHTML = `<div class="w-100 h-100 bg-dark" style="min-height: 300px;"></div>`;
            }

            // Teknolojiler ve Butonlar (Güncellendi)
            const tagsHTML = project.tags.map((tag) => {
                return `<span class="brutal-tag">${tag}</span>`;
            }).join('');

            const modalLiveBtn = project.liveUrl ? `<a href="${project.liveUrl}" target="_blank" class="brutal-btn-primary text-center text-decoration-none fs-5">🌐 CANLI SİTE</a>` : '';
            const modalGithubBtn = project.githubUrl ? `<a href="${project.githubUrl}" target="_blank" class="brutal-btn-secondary text-center text-decoration-none fs-5">💻 GITHUB KODU</a>` : '';
            const cardLiveBtn = project.liveUrl ? `<a href="${project.liveUrl}" target="_blank" class="brutal-btn-primary text-center text-decoration-none py-2 px-2 fs-6 flex-grow-1">🌐 SİTEYE GİT</a>` : '';
            const cardGithubBtn = project.githubUrl ? `<a href="${project.githubUrl}" target="_blank" class="brutal-btn-secondary text-center text-decoration-none py-2 px-2 fs-6 flex-grow-1">💻 KODU GÖR</a>` : '';

            // 3. KART TASARIMI (SİBERPUNK PANEL)
            const cardHTML = `
            <div class="col-md-6 col-lg-4">
                <div class="brutal-card h-100 d-flex flex-column">
                    <div class="brutal-card-img position-relative" data-bs-toggle="modal" data-bs-target="#modal-${id}" style="cursor: pointer;">
                        ${cardMediaHTML}
                        <div class="brutal-overlay fw-bold fs-4">İNCELE</div>
                    </div>
                    <div class="p-4 d-flex flex-column flex-grow-1">
                        <h3 class="fw-bolder mb-3 text-uppercase" style="color: var(--neon-cyan); text-shadow: 0 0 8px rgba(0,243,255,0.4);">${project.title}</h3>
                        <p class="fs-6 fw-light mb-4 text-light opacity-75">${project.description}</p>
                        <div class="d-flex flex-wrap gap-2 mt-auto mb-4">${tagsHTML}</div>
                        <div class="d-flex gap-2 w-100 mt-2">${cardLiveBtn}${cardGithubBtn}</div>
                    </div>
                </div>
            </div>`;
            container.innerHTML += cardHTML;

            // 4. MODAL TASARIMI (HOLOGRAM DETAY EKRANI)
            const modalHTML = `
            <div class="modal fade" id="modal-${id}" tabindex="-1" aria-hidden="true">
                <div class="modal-dialog modal-xl modal-dialog-centered">
                    <div class="modal-content brutal-modal">
                        <div class="modal-body p-0">
                            <div class="row g-0 h-100">
                                
                                <div class="col-lg-8 border-end border-dark d-flex flex-column">
                                    <div class="d-flex align-items-center justify-content-center w-100 brutal-modal-media border-bottom border-dark p-0" style="background: rgba(0,0,0,0.5);">
                                        ${modalMediaHTML}
                                    </div>
                                    <div class="p-4 flex-grow-1">
                                        <h4 class="fw-bolder mb-3 text-uppercase" style="color: var(--neon-cyan);"><i class="bi bi-cpu text-cyan me-2"></i>Sistem Kaydı</h4>
                                        <p class="fs-5 fw-light lh-base mb-0 text-light opacity-75">${project.description}</p>
                                    </div>
                                </div>
                                
                                <div class="col-lg-4 p-4 p-lg-5 d-flex flex-column position-relative" style="background: rgba(10,14,23,0.8);">
                                    <button type="button" class="btn-close brutal-close position-absolute top-0 end-0 m-4" data-bs-dismiss="modal"></button>
                                    <span class="brutal-badge text-uppercase d-inline-block mb-3 align-self-start mt-2 mt-lg-0" style="color: var(--neon-purple); border-color: var(--neon-purple); background: transparent;">Aktif Prototip</span>
                                    <h2 class="display-6 fw-bolder mb-4 text-uppercase border-bottom border-dark pb-3" style="color: #fff; text-shadow: 0 0 10px rgba(255,255,255,0.3);">${project.title}</h2>
                                    <div class="mb-5">
                                        <h5 class="fw-bolder mb-3 text-uppercase text-secondary">Bağımlılıklar</h5>
                                        <div class="d-flex flex-wrap gap-2">${tagsHTML}</div>
                                    </div>
                                    <div class="mt-auto d-flex flex-column gap-3 pt-4 border-top border-dark">${modalLiveBtn}${modalGithubBtn}</div>
                                </div>
                                
                            </div>
                        </div>
                    </div>
                </div>
            </div>`;
            modalsContainer.innerHTML += modalHTML;
        });

    } catch (error) {
        console.error("Projeler yüklenirken hata:", error);
    }
}
document.addEventListener('DOMContentLoaded', loadPortfolio);

