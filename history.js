async function initHistory() {
    const response = await fetch('dish.json');
    const DISHES = await response.json();
    let history = JSON.parse(localStorage.getItem('ordersHistory') || '[]');
    history.sort((a, b) => {
        const dateA = new Date(a.created_at).getTime() || 0;
        const dateB = new Date(b.created_at).getTime() || 0;
        return dateB - dateA;
    });
    renderTable(history, DISHES);
}

function renderTable(history, DISHES) {
    const tbody = document.getElementById('orders-body');
    tbody.innerHTML = '';

    if (history.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding: 20px;">Вы еще не сделали ни одного заказа.</td></tr>';
        return;
    }

    history.forEach((order, index) => {
        const tr = document.createElement('tr');
        let dateStr = 'Дата неизвестна';
        if (order.created_at) {
            const dateObj = new Date(order.created_at);
            if (!isNaN(dateObj.getTime())) {
                dateStr = dateObj.toLocaleString('ru-RU', { 
                    day: '2-digit', month: '2-digit', year: 'numeric', 
                    hour: '2-digit', minute: '2-digit' 
                });
            }
        }
        const dishNames = [];
        let total = 0;
        const keys = ['soup_id', 'main_course_id', 'salad_id', 'drink_id', 'dessert_id'];
        
        keys.forEach(key => {
            const dishKeyword = order[key];
            if (dishKeyword && dishKeyword !== 'undefined' && dishKeyword !== 'null') {
                const dish = DISHES.find(d => d.keyword === dishKeyword || d.id == dishKeyword);
                
                if (dish) {
                    dishNames.push(dish.name);
                    total += dish.price;
                } else {
                    dishNames.push(dishKeyword); 
                }
            }
        });
        const deliveryTime = order.delivery_type === 'by_time' ? (order.delivery_time || 'Не указано') : 'Как можно скорее (с 7:00 до 23:00)';
        const safeName = (order.full_name || '').replace(/'/g, "\\'");
        const safeComment = (order.comment || '').replace(/'/g, "\\'");
        const safeAddress = (order.delivery_address || '').replace(/'/g, "\\'");
        const safeEmail = (order.email || '').replace(/'/g, "\\'");

        tr.innerHTML = `
            <td>${index + 1}</td>
            <td>${dateStr}</td>
            <td>${dishNames.length > 0 ? dishNames.join(', ') : '<i>Нет данных</i>'}</td>
            <td>${total} ₽</td>
            <td>${deliveryTime}</td>
            <td>
                <button class="action-btn" onclick="openDetails(${order.id}, '${safeName}', '${safeAddress}', '${order.delivery_type}', '${order.delivery_time || ''}', '${order.phone || ''}', '${safeEmail}', '${safeComment}')">👁️</button>
                <button class="action-btn" onclick="openEdit(${order.id}, '${safeName}', '${safeEmail}', '${order.phone || ''}', '${safeAddress}', '${order.delivery_type}', '${order.delivery_time || ''}', '${safeComment}')">✏️</button>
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
                <div style="text-align: right; margin-top: 20px;"><button class="btn" onclick="closeModal()">ОК</button></div>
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
    const name = document.getElementById('edit-name').value;
    const email = document.getElementById('edit-email').value;
    const phone = document.getElementById('edit-phone').value;
    const address = document.getElementById('edit-address').value;
    const type = document.querySelector('input[name="edit-type"]:checked').value;
    let time = document.getElementById('edit-time').value;
    const comment = document.getElementById('edit-comment').value;
    if (type === 'by_time') {
        if (!time) {
            alert('Пожалуйста, укажите время доставки.');
            return;
        }
        const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
        if (!timeRegex.test(time)) {
            alert('Неверный формат времени. Используйте ЧЧ:ММ.');
            return;
        }

        const [hours, minutes] = time.split(':');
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
            return;}
        } else {
            time = "";
        }
    let history = JSON.parse(localStorage.getItem('ordersHistory') || '[]');
    const orderIndex = history.findIndex(o => o.id === id);
    if (orderIndex !== -1) {
        history[orderIndex].full_name = name;
        history[orderIndex].email = email;
        history[orderIndex].phone = phone;
        history[orderIndex].delivery_address = address;
        history[orderIndex].delivery_type = type;
        history[orderIndex].delivery_time = time;
        history[orderIndex].comment = comment;
        history[orderIndex].updated_at = new Date().toISOString();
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