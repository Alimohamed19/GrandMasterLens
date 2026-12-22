const menuBtn = document.getElementById("menu-btn");

menuBtn.addEventListener("click", () => {
    const menu = document.querySelector(".menu");
    
    // الجافاسكريبت هنا مش بيلخبط الدنيا، هو بس بيضيف أو يشيل الكلاس
    menu.classList.toggle("mobile-active");
});