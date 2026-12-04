async function initHistory() {
    const response = await fetch('dish.json');
    const DISHES = await response.json();
    let history = JSON.parse(localStorage.getItem('ordersHistory') || '[]');
    history.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    renderTable(history, DISHES);
}

function renderTable(history, DISHES) {
    const tbody = document.getElementById('orders-body');
    tbody.innerHTML = '';

    if (history.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Вы еще не сделали ни одного заказа.</td></tr>';
        return;
    }

    history.forEach((order, index) => {
        const tr = document.createElement('tr');
        const date = new Date(order.created_at).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
        const dishNames = [];
        let total = 0;
        ['soup_id', 'main_course_id', 'salad_id', 'drink_id', 'dessert_id'].forEach(cat => {
            if (order[cat]) {
                const dish = DISHES.find(d => d.keyword === order[cat]);
                if (dish) {
                    dishNames.push(dish.name);
                    total += dish.price;
                }
            }
        });
        const deliveryTime = order.delivery_type === 'by_time' ? order.delivery_time : 'Как можно скорее (с 7:00 до 23:00)';

        tr.innerHTML = `
            <td>${index + 1}</td>
            <td>${date}</td>
            <td>${dishNames.join(', ')}</td>
            <td>${total} ₽</td>
            <td>${deliveryTime}</td>
            <td>
                <button class="action-btn" onclick="openDetails(${order.id}, '${order.full_name}', '${order.delivery_address}', '${order.delivery_type}', '${order.delivery_time || ''}', '${order.phone}', '${order.email}', '${order.comment || ''}')">👁️</button>
                <button class="action-btn" onclick="openEdit(${order.id}, '${order.full_name}', '${order.email}', '${order.phone}', '${order.delivery_address}', '${order.delivery_type}', '${order.delivery_time || ''}', '${order.comment || ''}')">✏️</button>
                <button class="action-btn" onclick="openDelete(${order.id})">🗑️</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}
function openDetails(id, full_name, address, type, time, phone, email, comment) {
    const modal = document.getElementById('modal-container');
    const deliveryTime = type === 'by_time' ? time : 'Как можно скорее';
    
    modal.innerHTML = `
        <div class="modal-overlay">
            <div class="modal-box">
                <button class="modal-close" onclick="closeModal()">✕</button>
                <h3>Просмотр заказа</h3>
                <p><strong>Имя получателя:</strong> ${full_name}</p>
                <p><strong>Адрес доставки:</strong> ${address}</p>
                <p><strong>Время доставки:</strong> ${deliveryTime}</p>
                <p><strong>Телефон:</strong> ${phone}</p>
                <p><strong>Email:</strong> ${email}</p>
                <p><strong>Комментарий:</strong> ${comment || 'Нет'}</p>
                <div style="text-align: right; margin-top: 20px;">
                    <button class="btn" onclick="closeModal()">ОК</button>
                </div>
            </div>
        </div>
    `;
}
function openEdit(id, name, email, phone, address, type, time, comment) {
    const modal = document.getElementById('modal-container');
    modal.innerHTML = `
        <div class="modal-overlay">
            <div class="modal-box">
                <button class="modal-close" onclick="closeModal()">✕</button>
                <h3>Редактирование заказа</h3>
                <form id="edit-form" style="display: flex; flex-direction: column; gap: 10px;">
                    <label>Имя: <input type="text" id="edit-name" value="${name}" required></label>
                    <label>Email: <input type="email" id="edit-email" value="${email}" required></label>
                    <label>Телефон: <input type="tel" id="edit-phone" value="${phone}" required></label>
                    <label>Адрес: <input type="text" id="edit-address" value="${address}" required></label>
                    
                    <div style="display: flex; gap: 10px;">
                        <label><input type="radio" name="edit-type" value="now" ${type === 'now' ? 'checked' : ''}> Как можно скорее</label>
                        <label><input type="radio" name="edit-type" value="by_time" ${type === 'by_time' ? 'checked' : ''}> Ко времени</label>
                    </div>
                    <label>Время: <input type="time" id="edit-time" value="${time}"></label>
                    <label>Комментарий: <textarea id="edit-comment">${comment}</textarea></label>

                    <div style="text-align: right; margin-top: 10px;">
                        <button type="button" class="btn" onclick="closeModal()">Отмена</button>
                        <button type="submit" class="btn" style="background-color: green; color: white;">Сохранить</button>
                    </div>
                </form>
            </div>
        </div>
    `;

    document.getElementById('edit-form').addEventListener('submit', function(e) {
        e.preventDefault();
        saveEdit(id);
    });
}
function saveEdit(id) {
    let history = JSON.parse(localStorage.getItem('ordersHistory') || '[]');
    const orderIndex = history.findIndex(o => o.id === id);
    
    if (orderIndex !== -1) {
        history[orderIndex].full_name = document.getElementById('edit-name').value;
        history[orderIndex].email = document.getElementById('edit-email').value;
        history[orderIndex].phone = document.getElementById('edit-phone').value;
        history[orderIndex].delivery_address = document.getElementById('edit-address').value;
        history[orderIndex].delivery_type = document.querySelector('input[name="edit-type"]:checked').value;
        history[orderIndex].delivery_time = document.getElementById('edit-time').value;
        history[orderIndex].comment = document.getElementById('edit-comment').value;

        localStorage.setItem('ordersHistory', JSON.stringify(history));
        closeModal();
        alert('Заказ успешно изменён!');
        initHistory(); 
    }
}

function openDelete(id) {
    const modal = document.getElementById('modal-container');
    modal.innerHTML = `
        <div class="modal-overlay">
            <div class="modal-box">
                <button class="modal-close" onclick="closeModal()">✕</button>
                <h3>Удаление заказа</h3>
                <p>Вы уверены, что хотите удалить заказ?</p>
                <div style="text-align: right; margin-top: 20px;">
                    <button class="btn" onclick="closeModal()">Отмена</button>
                    <button class="btn" style="background-color: #cc0000; color: white;" onclick="confirmDelete(${id})">Да</button>
                </div>
            </div>
        </div>
    `;
}
function confirmDelete(id) {
    let history = JSON.parse(localStorage.getItem('ordersHistory') || '[]');
    history = history.filter(order => order.id !== id); 
    
    localStorage.setItem('ordersHistory', JSON.stringify(history));
    closeModal();
    alert('Заказ успешно удален!');
    initHistory();
}
    
function closeModal() {
    document.getElementById('modal-container').innerHTML = '';
}

document.addEventListener('DOMContentLoaded', initHistory);