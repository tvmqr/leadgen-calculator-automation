const form = document.querySelector('#calc-form');
const totalPrice = document.querySelector('#total-price');
const sumArea = document.querySelector('#sum-area');
const sumMaterials = document.querySelector('#sum-materials');
const sumServices = document.querySelector('#sum-services');
const submitBtn = document.querySelector('#submit-btn');

const formatMoney = (amount) =>
    new Intl.NumberFormat('ru-RU', {
        style: 'currency',
        currency: 'RUB',
        maximumFractionDigits: 0
    }).format(amount);

// Единое состояние расчёта — оно же уходит в JSON-payload на вебхук.
let currentData = {
    area: 0,
    renovationType: '',
    propertyType: '',
    materialLevel: '',
    serviceElectrical: false,
    servicePlumbing: false,
    serviceDebris: false,
    total: 0
};

function calculate() {
    const formData = new FormData(form);
    const area = Number(formData.get('area'));
    currentData.area = area;

    // При пустой или некорректной площади обнуляем итог, чтобы не показывать NaN.
    if (!area || area < 1) {
        totalPrice.textContent = sumArea.textContent = sumMaterials.textContent = sumServices.textContent = '0 ₽';
        currentData.total = 0;
        return;
    }

    currentData.renovationType = formData.get('renovation-type');
    currentData.propertyType = formData.get('property-type');
    currentData.materialLevel = formData.get('material-level');
    currentData.serviceElectrical = !!formData.get('service-electrical');
    currentData.servicePlumbing = !!formData.get('service-plumbing');
    currentData.serviceDebris = !!formData.get('service-debris');

    const typeMultiplier =
        currentData.renovationType === 'capital'
            ? 1.8
            : (currentData.renovationType === 'designer' ? 3 : 1);

    let areaCost = area * 8000 * typeMultiplier;
    if (currentData.propertyType === 'secondary') areaCost *= 1.15;

    const materialCost = currentData.materialLevel === 'premium' ? areaCost * 0.4 : areaCost * 0.2;
    const servicesCost =
        (currentData.serviceElectrical ? 15000 : 0) +
        (currentData.servicePlumbing ? 12000 : 0) +
        (currentData.serviceDebris ? 5000 : 0);

    currentData.total = areaCost + materialCost + servicesCost;
    totalPrice.textContent = formatMoney(currentData.total);
    sumArea.textContent = formatMoney(areaCost);
    sumMaterials.textContent = formatMoney(materialCost);
    sumServices.textContent = formatMoney(servicesCost);
    saveToStorage();
}

// Захватываем все 5 UTM-меток из query string; при прямом заходе подставляем явные дефолты.
function getUTMData() {
    const params = new URLSearchParams(window.location.search);
    return {
        utm_source: params.get('utm_source') || 'direct',
        utm_medium: params.get('utm_medium') || 'none',
        utm_campaign: params.get('utm_campaign') || 'none',
        utm_content: params.get('utm_content') || 'none',
        utm_term: params.get('utm_term') || 'none'
    };
}

function saveToStorage() {
    localStorage.setItem('calcData', JSON.stringify({
        area: document.querySelector('#area').value,
        propertyType: document.querySelector('#prop-input').value,
        renovationType: document.querySelector('#reno-input').value,
        materialLevel: document.querySelector('#mat-input').value,
        electrical: document.querySelector('#service-electrical').checked,
        plumbing: document.querySelector('#service-plumbing').checked,
        debris: document.querySelector('#service-debris').checked
    }));
}

function loadFromStorage() {
    let data = null;
    // Защита от битого JSON в localStorage, чтобы скрипт не падал при старте.
    try {
        data = JSON.parse(localStorage.getItem('calcData'));
    } catch {
        return;
    }
    if (!data) return;

    document.querySelector('#area').value = data.area;
    document.querySelector('#prop-input').value = data.propertyType;
    document.querySelector('#reno-input').value = data.renovationType;
    document.querySelector('#mat-input').value = data.materialLevel;
    document.querySelector('#service-electrical').checked = data.electrical;
    document.querySelector('#service-plumbing').checked = data.plumbing;
    document.querySelector('#service-debris').checked = data.debris;

    // Синхронизируем отображаемый текст кастомных селектов со скрытыми <input>.
    document.querySelectorAll('.custom-select').forEach((s) => {
        const val = s.previousElementSibling.value;
        const opt = s.querySelector(`li[data-value="${val}"]`);
        if (opt) {
            s.querySelectorAll('li').forEach((li) => li.classList.remove('selected'));
            opt.classList.add('selected');
            s.querySelector('.custom-select__trigger span').textContent = opt.textContent;
        }
    });

    calculate();
}

submitBtn.addEventListener('click', async function (event) {
    event.preventDefault();
    const areaIn = document.querySelector('#area');
    const nameIn = document.querySelector('#user-name');
    const contIn = document.querySelector('#user-contact');
    const statusMsg = document.querySelector('#form-status');

    [areaIn, nameIn, contIn].forEach((i) => i.classList.remove('error'));
    document.querySelectorAll('.error-message').forEach((e) => e.classList.remove('is-visible'));

    let isValid = true;
    if (currentData.area < 1) {
        document.querySelector('#area-error').classList.add('is-visible');
        areaIn.classList.add('error');
        isValid = false;
    }
    if (!nameIn.value.trim()) {
        document.querySelector('#name-error').classList.add('is-visible');
        nameIn.classList.add('error');
        isValid = false;
    }
    if (!contIn.value.trim()) {
        document.querySelector('#contact-error').classList.add('is-visible');
        contIn.classList.add('error');
        isValid = false;
    }
    if (!isValid) return;

    // Блокируем кнопку на время запроса для защиты от двойного клика и дублей лидов.
    submitBtn.textContent = 'Отправка...';
    submitBtn.disabled = true;

    try {
        const response = await fetch('https://0v1b2pv3-5678.euw.devtunnels.ms/webhook/lead', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                lead: { name: nameIn.value.trim(), contact: contIn.value.trim() },
                calc: currentData,
                marketing: getUTMData(),
                meta: { url: window.location.href }
            })
        });

        if (response.ok) {
            statusMsg.textContent = 'Успешно! Заявка отправлена.';
            statusMsg.className = 'form-status is-success';
            // Контакты очищаем только после подтверждённого HTTP 2xx.
            [nameIn, contIn].forEach((i) => (i.value = ''));
        } else {
            throw new Error('Server error');
        }
    } catch (err) {
        console.error('Ошибка:', err);
        statusMsg.textContent = 'Ошибка, попробуйте позже';
        statusMsg.className = 'form-status is-error';
    } finally {
        submitBtn.textContent = 'Рассчитать стоимость';
        submitBtn.disabled = false;
    }
});

// Снимаем подсветку ошибки сразу при повторном вводе в соответствующее поле.
const errorMap = { 'user-name': '#name-error', 'user-contact': '#contact-error', 'area': '#area-error' };
Object.entries(errorMap).forEach(([inputId, errorId]) => {
    document.querySelector(`#${inputId}`).addEventListener('input', (e) => {
        e.target.classList.remove('error');
        document.querySelector(errorId)?.classList.remove('is-visible');
    });
});

form.addEventListener('input', calculate);
form.addEventListener('change', calculate);
loadFromStorage();
calculate();

// Кастомные селекты: пишут выбранное значение в соседний hidden input для FormData.
const customSelects = document.querySelectorAll('.custom-select');
customSelects.forEach((s) => {
    s.querySelector('.custom-select__trigger').addEventListener('click', (e) => {
        e.stopPropagation();
        s.classList.toggle('open');
    });
    s.querySelectorAll('.custom-select__options li').forEach((o) => {
        o.addEventListener('click', () => {
            s.querySelectorAll('.custom-select__options li').forEach((li) => li.classList.remove('selected'));
            o.classList.add('selected');
            s.querySelector('span').textContent = o.textContent;
            s.previousElementSibling.value = o.dataset.value;
            s.classList.remove('open');
            calculate();
        });
    });
});

// Закрываем открытые выпадашки по клику вне элемента.
document.addEventListener('click', (e) => {
    customSelects.forEach((s) => {
        if (!s.contains(e.target)) s.classList.remove('open');
    });
});