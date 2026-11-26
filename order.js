async function initCheckout() {
    try {
        const response = await fetch('dish.json');
        if (!response.ok) throw new Error('Ошибка загрузки меню');
        const DISHES = await response.json();
        const savedOrder = localStorage.getItem('userOrder');
        const order = savedOrder ? JSON.parse(savedOrder) : { soup: '', mainDish: '', salads: '', drink: '', desserts: '' };
        renderOrderList(order, DISHES);
        renderSummary(order, DISHES);

    } catch (error) {
        console.error('Ошибка инициализации:', error);
        alert('Не удалось загрузить данные для оформления заказа.');
    }
}

function renderOrderList(order, DISHES) {
    const container = document.getElementById('order-list');
    const emptyMsg = document.getElementById('empty-order-msg');
    const template = document.getElementById('template-delete').content;
    
    let hasItems = false;

    container.innerHTML = '';

    for (const category in order) {
        const keyword = order[category];
        if (keyword) {
            hasItems = true;
            const dish = DISHES.find(d => d.keyword === keyword);
            if (!dish) continue;

            const card = template.cloneNode(true);
            card.querySelector('img').src = dish.image;
            card.querySelector('.dish__price').textContent = dish.price + '₽';
            card.querySelector('.dish__name').textContent = dish.name;
            card.querySelector('.dish__weight').textContent = dish.count;
            card.querySelector('.delete-btn').addEventListener('click', function() {

                order[category] = '';
                localStorage.setItem('userOrder', JSON.stringify(order));
                renderOrderList(order, DISHES);
                renderSummary(order, DISHES);
            });

            container.appendChild(card);
        }
    }

    if (hasItems) {
        container.hidden = false;
        emptyMsg.hidden = true;
    } else {
        container.hidden = true;
        emptyMsg.hidden = false;
    }
}

function renderSummary(order, DISHES) {
    const summaryContainer = document.getElementById('checkout-summary');
    const totalEl = document.getElementById('checkout-total');
    summaryContainer.innerHTML = '';
    let total = 0;

    const names = { soup: 'Суп', mainDish: 'Главное блюдо', salads: 'Салат', drink: 'Напиток', desserts: 'Десерт' };

    for (const category in order) {
        const keyword = order[category];
        const p = document.createElement('p');
        p.style.margin = '5px 0';
        
        if (keyword) {
            const dish = DISHES.find(d => d.keyword === keyword);
            if (dish) {
                p.textContent = `${names[category]}: ${dish.name} — ${dish.price} ₽`;
                total += dish.price;
            }
        } else {
            p.textContent = `${names[category]}: Не выбран(о)`;
            p.style.color = '#999';
        }
        summaryContainer.appendChild(p);
    }
    totalEl.textContent = total;
}

document.getElementById('checkout-form').addEventListener('submit', async function(event) {
    event.preventDefault();
    const formData = new FormData(this);
    const response = await fetch('dish.json');
    const DISHES = await response.json();
    const order = JSON.parse(localStorage.getItem('userOrder'));
    const data = {
        full_name: formData.get('full_name'),
        email: formData.get('email'),
        subscribe: formData.get('subscribe') ? 1 : 0,
        phone: formData.get('phone'),
        delivery_address: formData.get('delivery_address'),
        delivery_type: formData.get('delivery_type'),
        comment: formData.get('comment') || "",
    };

    if (data.delivery_type === 'by_time') {
        data.delivery_time = formData.get('delivery_time');
    }
    if (order.soup) data.soup_id = DISHES.find(d => d.keyword === order.soup)?.id;
    if (order.mainDish) data.main_course_id = DISHES.find(d => d.keyword === order.mainDish)?.id;
    if (order.salads) data.salad_id = DISHES.find(d => d.keyword === order.salads)?.id;
    if (order.drink) data.drink_id = DISHES.find(d => d.keyword === order.drink)?.id;
    if (order.desserts) data.dessert_id = DISHES.find(d => d.keyword === order.desserts)?.id;

    try {
        const apiResponse = await fetch(`${API_URL}/labs/api/orders?api_key=${API_KEY}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        if (apiResponse.ok) {
            alert('Заказ успешно оформлен!');
            localStorage.removeItem('userOrder');
            window.location.href = 'lunch.html'; 
        } else {
            const err = await apiResponse.json();
            alert('Ошибка сервера: ' + (err.error || 'Попробуйте позже'));
        }
    } catch (error) {
        alert('Ошибка сети. Проверьте подключение.');
    }
});

document.addEventListener('DOMContentLoaded', initCheckout);