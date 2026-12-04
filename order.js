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
                const isEmpty = !order.soup && !order.mainDish && !order.salads && !order.drink && !order.desserts;
                if (isEmpty) {
                    localStorage.removeItem('userOrder');
                } else {
                    localStorage.setItem('userOrder', JSON.stringify(order));
                }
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
    const deliveryType = formData.get('delivery_type');
    let deliveryTime = formData.get('delivery_time');
    if (deliveryType === 'by_time') {
        if (!deliveryTime) {
            alert('Пожалуйста, укажите время доставки.');
            return;
        }
        const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
        if (!timeRegex.test(deliveryTime)) {
            alert('Неверный формат времени. Используйте ЧЧ:ММ.');
            return;
        }
        const [hours, minutes] = deliveryTime.split(':');
        if (parseInt(minutes) % 5 !== 0) {
            alert('Время доставки должно быть кратно 5 минутам.');
            return;
        }
        const timeAsMinutes = parseInt(hours) * 60 + parseInt(minutes);
        if (timeAsMinutes < 7 * 60 || timeAsMinutes > 23 * 60) {
            alert('Доступное время доставки с 7:00 до 23:00.');
            return;
        }
        const now = new Date();
        const currentMinutes = now.getHours() * 60 + now.getMinutes();
        if (timeAsMinutes < currentMinutes) {
            alert('Время доставки не может быть раньше текущего времени.');
            return;
        }}
    const savedOrder = localStorage.getItem('userOrder');
    const order = savedOrder ? JSON.parse(savedOrder) : {};
    if (!order || (!order.soup && !order.mainDish && !order.salads && !order.drink && !order.desserts)) {
        alert('Ваш заказ пуст. Добавьте хотя бы одно блюдо на странице "Собрать ланч".');
        return;
    }
    const { soup, mainDish, salads, drink, desserts } = order;
    let errorMessage = '';
    if (soup && mainDish && salads && !drink) {
        errorMessage = "Выберите напиток";
    }
    else if (soup && !mainDish && !salads) {
        errorMessage = "Выберите главное блюдо/салат/стартер";
    }
    else if (salads && !soup && !mainDish) {
        errorMessage = "Выберите суп или главное блюдо";
    }
    else if ((drink || desserts) && !soup && !mainDish && !salads) {
        errorMessage = "Выберите главное блюдо";
    }
    else if (mainDish && !soup && !salads && !drink) {
         errorMessage = "Выберите салат или напиток";
    }
    if (errorMessage) {
        alert(errorMessage + '. Пожалуйста, вернитесь на страницу "Собрать ланч" и дополните заказ.');
        return;
    }
    const response = await fetch('dish.json');
    const DISHES = await response.json();
    const data = {
        full_name: formData.get('full_name'),
        email: formData.get('email'),
        subscribe: formData.get('subscribe') ? 1 : 0,
        phone: formData.get('phone'),
        delivery_address: formData.get('delivery_address'),
        delivery_type: formData.get('delivery_type'),
        comment: formData.get('comment') || "",
        created_at: new Date().toISOString(),
    };

    if (data.delivery_type === 'by_time') {
        data.delivery_time = formData.get('delivery_time');
    }
    if (order.soup) data.soup_id = order.soup;
    if (order.mainDish) data.main_course_id = order.mainDish;
    if (order.salads) data.salad_id = order.salads;
    if (order.drink) data.drink_id = order.drink;
    if (order.desserts) data.dessert_id = order.desserts;

     try {
        await new Promise(resolve => setTimeout(resolve, 500)); 
        const history = JSON.parse(localStorage.getItem('ordersHistory') || '[]');
        data.id = Math.floor(Math.random() * 10000);
        history.push(data);
        localStorage.setItem('ordersHistory', JSON.stringify(history));
        localStorage.removeItem('userOrder');
        alert('Заказ успешно оформлен!');
        window.location.href = 'lunch.html'; 
    } catch (error) {
        console.error('Ошибка:', error);
        alert('Произошла ошибка при оформлении.');
    }
});

document.addEventListener('DOMContentLoaded', initCheckout);