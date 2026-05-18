// Sayfa yüklendiğinde çalıştır
document.addEventListener("DOMContentLoaded", function() {
    
    // 1. Kaydırma (Fade-in) Animasyonu Kontrolü
    const sections = document.querySelectorAll(".fade-in-section");

    // Öğenin ekrana girip girmediğini kontrol eden ayarlar
    const observerOptions = {
        root: null, // Tarayıcı viewport'u
        threshold: 0.15, // Öğenin %15'i göründüğünde tetikle
        rootMargin: "0px 0px -50px 0px" // Tetiklenmeyi biraz geciktir (daha doğal his)
    };

    const observer = new IntersectionObserver(function(entries, observer) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                // Ekrana girdiyse "visible" sınıfını ekle
                entry.target.classList.add("visible");
                // Bir kez göründükten sonra izlemeyi bırak (performans için)
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    // Tüm .fade-in-section öğelerini izlemeye başla
    sections.forEach(section => {
        observer.observe(section);
    });

});