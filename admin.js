import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { getFirestore, collection, addDoc, onSnapshot, deleteDoc, doc, serverTimestamp, query, orderBy, updateDoc } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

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
const auth = getAuth(app);
const db = getFirestore(app);

const loginScreen = document.getElementById('loginScreen');
const adminDashboard = document.getElementById('adminDashboard');
const loginForm = document.getElementById('loginForm');
const logoutBtn = document.getElementById('logoutBtn');
const addProjectForm = document.getElementById('addProjectForm');
const projectsList = document.getElementById('projectsList');
const formTitle = document.getElementById('formTitle');
const submitBtn = document.getElementById('submitBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');

let isEditing = false;
let currentEditId = null;
let currentProjects = []; 

onAuthStateChanged(auth, (user) => {
    if (user) {
        loginScreen.classList.add('d-none');
        adminDashboard.classList.remove('d-none');
        loadProjects();
    } else {
        loginScreen.classList.remove('d-none');
        adminDashboard.classList.add('d-none');
    }
});

loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('adminEmail').value;
    const password = document.getElementById('adminPassword').value;
    const btn = loginForm.querySelector('button');
    const originalText = btn.innerHTML;
    btn.innerHTML = "GİRİŞ YAPILIYOR...";

    signInWithEmailAndPassword(auth, email, password)
        .then(() => { 
            loginForm.reset(); 
            btn.innerHTML = originalText;
        })
        .catch((error) => {
            alert("Hata: Bilgileri kontrol et. " + error.message);
            btn.innerHTML = originalText;
        });
});

logoutBtn.addEventListener('click', () => signOut(auth));

function resetForm() {
    addProjectForm.reset();
    isEditing = false;
    currentEditId = null;
    formTitle.innerText = "YENİ PROJE EKLE";
    submitBtn.innerHTML = 'EKLE <i class="bi bi-plus-lg"></i>';
    cancelEditBtn.classList.add('d-none');
}

cancelEditBtn.addEventListener('click', resetForm);

addProjectForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = document.getElementById('projTitle').value;
    const desc = document.getElementById('projDesc').value;
    const media = document.getElementById('projMedia').value;
    const tags = document.getElementById('projTags').value;
    const live = document.getElementById('projLive').value;
    const github = document.getElementById('projGithub').value;
    
    // YENİ: Galeri linklerini alıp satır satır parçalayarak diziye çeviriyoruz
    const galleryText = document.getElementById('projGallery').value;
    const gallery = galleryText.split('\n').map(link => link.trim()).filter(link => link !== '');

    const originalBtnText = submitBtn.innerHTML;
    submitBtn.innerHTML = "KAYDEDİLİYOR...";
    submitBtn.disabled = true;

    try {
        const projectData = {
            title: title,
            description: desc,
            mediaUrl: media, // Kapak
            galleryUrls: gallery, // YENİ: Ekstra Galeri dizisi
            tags: tags.split(',').map(tag => tag.trim()),
            liveUrl: live,     
            githubUrl: github  
        };

        if (isEditing) {
            await updateDoc(doc(db, "projects", currentEditId), projectData);
        } else {
            projectData.createdAt = serverTimestamp();
            await addDoc(collection(db, "projects"), projectData);
        }
        resetForm();
    } catch (error) {
        alert("Kayıt sırasında hata oluştu: " + error.message);
    } finally {
        submitBtn.innerHTML = originalBtnText;
        submitBtn.disabled = false;
    }
});

function loadProjects() {
    const q = query(collection(db, "projects"), orderBy("createdAt", "desc"));
    
    onSnapshot(q, (snapshot) => {
        projectsList.innerHTML = ''; 
        currentProjects = []; 
        if(snapshot.empty) {
            projectsList.innerHTML = '<div class="p-3 bg-white border border-dark border-3 fw-bold">Henüz hiç proje eklemedin.</div>';
            return;
        }

        snapshot.forEach((docSnap) => {
            const project = docSnap.data();
            project.id = docSnap.id;
            currentProjects.push(project); 
            
            const div = document.createElement('div');
            div.className = "p-3 bg-white border border-dark border-3 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3";
            div.innerHTML = `
                <div>
                    <span class="fw-bolder fs-5 text-uppercase d-block">${project.title}</span>
                    <small class="fw-bold d-block mt-1 text-muted">${project.tags.join(' - ')}</small>
                </div>
                <div class="d-flex gap-2">
                    <button class="brutal-btn-secondary bg-white text-dark px-3 py-1 edit-btn" data-id="${project.id}">DÜZENLE</button>
                    <button class="brutal-btn-primary bg-dark text-white px-3 py-1 delete-btn" data-id="${project.id}">SİL</button>
                </div>
            `;
            projectsList.appendChild(div);
        });

        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const id = e.target.getAttribute('data-id');
                if(confirm('Bu projeyi kalıcı olarak silmek istediğine emin misin?')) {
                    if (isEditing && currentEditId === id) resetForm();
                    await deleteDoc(doc(db, "projects", id));
                }
            });
        });

        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.getAttribute('data-id');
                const targetProject = currentProjects.find(p => p.id === id);
                
                document.getElementById('projTitle').value = targetProject.title || '';
                document.getElementById('projDesc').value = targetProject.description || '';
                document.getElementById('projMedia').value = targetProject.mediaUrl || '';
                document.getElementById('projTags').value = targetProject.tags ? targetProject.tags.join(', ') : '';
                document.getElementById('projLive').value = targetProject.liveUrl || '';
                document.getElementById('projGithub').value = targetProject.githubUrl || '';
                
                // YENİ: Düzenlerken galeri linklerini tekrar alt alta forma doldur
                document.getElementById('projGallery').value = targetProject.galleryUrls ? targetProject.galleryUrls.join('\n') : '';

                isEditing = true;
                currentEditId = id;
                formTitle.innerText = "PROJEYİ DÜZENLE";
                submitBtn.innerHTML = 'GÜNCELLE <i class="bi bi-pencil-square"></i>';
                cancelEditBtn.classList.remove('d-none');
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        });
    });
}