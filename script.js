const form = document.querySelector('#calc-form');
const totalPrice = document.querySelector('#total-price');
const sumArea = document.querySelector('#sum-area');
const sumMaterials = document.querySelector('#sum-materials');
const sumServices = document.querySelector('#sum-services');
const submitBtn = document.querySelector('#submit-btn');

const formatMoney = (amount) => '$' + new Intl.NumberFormat('en-US').format(amount);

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

    if (!area || area < 1) {
        totalPrice.textContent = sumArea.textContent = sumMaterials.textContent = sumServices.textContent = '$0';
        currentData.total = 0;
        return;
    }

    const renovationType = formData.get('renovation-type') || '';
    const propertyType = formData.get('property-type') || '';
    const materialLevel = formData.get('material-level') || '';

    currentData.renovationType = renovationType;
    currentData.propertyType = propertyType;
    currentData.materialLevel = materialLevel;
    currentData.serviceElectrical = Boolean(formData.get('service-electrical'));
    currentData.servicePlumbing = Boolean(formData.get('service-plumbing'));
    currentData.serviceDebris = Boolean(formData.get('service-debris'));

    let areaCost = area * 500;
    if (renovationType === 'capital') areaCost *= 1.5;
    if (renovationType === 'designer') areaCost *= 2.5;
    if (propertyType === 'secondary') areaCost *= 1.1;

    const materialCost = materialLevel === 'premium' ? areaCost * 0.3 : 0;
    const servicesCost =
        (currentData.serviceElectrical ? 1500 : 0) +
        (currentData.servicePlumbing ? 1200 : 0) +
        (currentData.serviceDebris ? 500 : 0);

    currentData.total = areaCost + materialCost + servicesCost;

    totalPrice.textContent = formatMoney(currentData.total);
    sumArea.textContent = formatMoney(areaCost);
    sumMaterials.textContent = formatMoney(materialCost);
    sumServices.textContent = formatMoney(servicesCost);
}

function getUTMData() {
    const params = new URLSearchParams(window.location.search);
    return {
        utm_source: params.get('utm_source') || 'direct',
        utm_medium: params.get('utm_medium') || 'none',
        utm_campaign: params.get('utm_campaign') || 'none'
    };
}

submitBtn.addEventListener('click', async function (event) {
    event.preventDefault();
    const nameInput = document.querySelector('#user-name');
    const contactInput = document.querySelector('#user-contact');
    const name = nameInput ? nameInput.value.trim() : '';
    const contact = contactInput ? contactInput.value.trim() : '';

    if (!name || !contact) {
        alert('Please fill name and contact!');
        return;
    }
    if (!currentData.area || currentData.area < 1) {
        alert('Enter valid area!');
        return;
    }

    const originalBtnText = submitBtn.textContent;
    submitBtn.textContent = 'Sending...';
    submitBtn.disabled = true;

    try {
        const response = await fetch('URL_ИЗ_N8N', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                lead: { name, contact },
                calc: currentData,
                marketing: getUTMData(),
                meta: { url: window.location.href }
            })
        });

        if (!response.ok) {
            throw new Error('Request failed');
        }

        submitBtn.textContent = 'Success! ✓';
        if (nameInput) nameInput.value = '';
        if (contactInput) contactInput.value = '';

        setTimeout(() => {
            submitBtn.textContent = originalBtnText || 'Get exact estimate';
            submitBtn.disabled = false;
        }, 3000);
    } catch {
        submitBtn.textContent = 'Error. Try again';
        submitBtn.disabled = false;
    }
});

if (form) {
    form.addEventListener('input', calculate);
    form.addEventListener('change', calculate);
}
calculate();

// ===== CUSTOM SELECT LOGIC =====
const customSelects = document.querySelectorAll('.custom-select');
customSelects.forEach((select) => {
    const trigger = select.querySelector('.custom-select__trigger');
    const options = select.querySelectorAll('.custom-select__options li');
    const hiddenInput = select.previousElementSibling;
    const labelSpan = trigger ? trigger.querySelector('span') : null;

    if (trigger) {
        trigger.addEventListener('click', (e) => {
            e.stopPropagation();
            customSelects.forEach((s) => {
                if (s !== select) s.classList.remove('open');
            });
            select.classList.toggle('open');
        });
    }

    options.forEach((option) => {
        option.addEventListener('click', () => {
            options.forEach((o) => o.classList.remove('selected'));
            option.classList.add('selected');

            if (labelSpan) {
                labelSpan.textContent = option.textContent;
            }
            if (hiddenInput && option.dataset.value !== undefined) {
                hiddenInput.value = option.dataset.value;
            }

            select.classList.remove('open');
            calculate();
        });
    });
});

document.addEventListener('click', (e) => {
    customSelects.forEach((select) => {
        if (!select.contains(e.target)) {
            select.classList.remove('open');
        }
    });
});