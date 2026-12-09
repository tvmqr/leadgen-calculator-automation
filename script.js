const form = document.querySelector('#calc-form');
const totalPrice = document.querySelector('#total-price');
const sumArea = document.querySelector('#sum-area');
const sumMaterials = document.querySelector('#sum-materials');
const sumServices = document.querySelector('#sum-services');
const submitBtn = document.querySelector('#submit-btn');

const formatMoney = (amount) => new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(amount);

let currentData = { area: 0, renovationType: '', propertyType: '', materialLevel: '', serviceElectrical: false, servicePlumbing: false, serviceDebris: false, total: 0 };

function calculate() {
    const formData = new FormData(form);
    const area = Number(formData.get('area'));
    currentData.area = area;
    if (!area || area < 1) {
        totalPrice.textContent = sumArea.textContent = sumMaterials.textContent = sumServices.textContent = '0 ₽';
        currentData.total = 0; return;
    }
    currentData.renovationType = formData.get('renovation-type');
    currentData.propertyType = formData.get('property-type');
    currentData.materialLevel = formData.get('material-level');
    currentData.serviceElectrical = !!formData.get('service-electrical');
    currentData.servicePlumbing = !!formData.get('service-plumbing');
    currentData.serviceDebris = !!formData.get('service-debris');

    let areaCost = area * 8000 * (currentData.renovationType === 'capital' ? 1.8 : (currentData.renovationType === 'designer' ? 3 : 1));
    if (currentData.propertyType === 'secondary') areaCost *= 1.15;
    
    let materialCost = currentData.materialLevel === 'premium' ? areaCost * 0.4 : areaCost * 0.2;
    let servicesCost = (currentData.serviceElectrical ? 15000 : 0) + (currentData.servicePlumbing ? 12000 : 0) + (currentData.serviceDebris ? 5000 : 0);

    currentData.total = areaCost + materialCost + servicesCost;
    totalPrice.textContent = formatMoney(currentData.total);
    sumArea.textContent = formatMoney(areaCost);
    sumMaterials.textContent = formatMoney(materialCost);
    sumServices.textContent = formatMoney(servicesCost);
}

function getUTMData() {
    const params = new URLSearchParams(window.location.search);
    return { utm_source: params.get('utm_source') || 'direct', utm_medium: params.get('utm_medium') || 'none', utm_campaign: params.get('utm_campaign') || 'none' };
}

submitBtn.addEventListener('click', async function (event) {
    event.preventDefault();
    const areaIn = document.querySelector('#area'), nameIn = document.querySelector('#user-name'), contIn = document.querySelector('#user-contact');
    [areaIn, nameIn, contIn].forEach(i => i.classList.remove('error'));
    document.querySelectorAll('.error-message').forEach(e => e.classList.remove('is-visible'));

    let isValid = true;
    if (currentData.area < 1) { document.querySelector('#area-error').classList.add('is-visible'); areaIn.classList.add('error'); isValid = false; }
    if (!nameIn.value.trim()) { document.querySelector('#name-error').classList.add('is-visible'); nameIn.classList.add('error'); isValid = false; }
    if (!contIn.value.trim()) { document.querySelector('#contact-error').classList.add('is-visible'); contIn.classList.add('error'); isValid = false; }
    if (!isValid) return;

    submitBtn.textContent = 'Отправка...'; submitBtn.disabled = true;
    try {
        const response = await fetch('URL_ИЗ_N8N', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ lead: { name: nameIn.value.trim(), contact: contIn.value.trim() }, calc: currentData, marketing: getUTMData(), meta: { url: window.location.href } })
        });
        if (response.ok) {
            submitBtn.textContent = 'Успешно! ✓';
            [nameIn, contIn].forEach(i => i.value = '');
            setTimeout(() => { submitBtn.textContent = 'Рассчитать стоимость'; submitBtn.disabled = false; }, 3000);
        } else throw new Error();
    } catch { submitBtn.textContent = 'Ошибка, попробуйте снова'; submitBtn.disabled = false; }
});

form.addEventListener('input', calculate); form.addEventListener('change', calculate); calculate();

// Селекты
const customSelects = document.querySelectorAll('.custom-select');
customSelects.forEach(s => {
    s.querySelector('.custom-select__trigger').addEventListener('click', (e) => { e.stopPropagation(); s.classList.toggle('open'); });
    s.querySelectorAll('.custom-select__options li').forEach(o => {
        o.addEventListener('click', () => {
            s.querySelectorAll('.custom-select__options li').forEach(li => li.classList.remove('selected'));
            o.classList.add('selected');
            s.querySelector('span').textContent = o.textContent;
            s.previousElementSibling.value = o.dataset.value;
            s.classList.remove('open'); calculate();
        });
    });
});
document.addEventListener('click', (e) => customSelects.forEach(s => { if (!s.contains(e.target)) s.classList.remove('open'); }));