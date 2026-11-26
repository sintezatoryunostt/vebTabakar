async function loadDishes() {
    try {
        const response = await fetch('dish.json');
        if (!response.ok) throw new Error(`Ошибка HTTP: ${response.status}`);
        const DISHES = await response.json();
        renderDishes(DISHES);
    } catch (error) {
        console.error('Не удалось загрузить блюда:', error);
        alert('Ошибка загрузки меню.');
    }
}

function renderDishes(DISHES) {
    const sortedDishes = [...DISHES].sort((a, b) => a.name.localeCompare(b.name, "ru"));
    const template = document.querySelector('#template');
    const templateContent = template.content;

    const savedOrder = localStorage.getItem('userOrder');
    if (savedOrder) {
        Object.assign(result, JSON.parse(savedOrder));
    }

    const checkoutPanel = document.querySelector('#checkout-panel');
    const costPanel = document.querySelector('#cost-panel');
    const checkoutBtn = document.querySelector('#checkout-btn');

    function saveOrderAndUpdatePanel() {
        localStorage.setItem('userOrder', JSON.stringify(result));

        let total = 0;
        for (const key in result) {
            if (result[key]) {
                const dish = DISHES.find(d => d.keyword === result[key]);
                if (dish) total += dish.price;
            }
        }
        
        costPanel.textContent = total;

        const { soup, mainDish, salads, drink, desserts } = result;
        let isComboValid = false;
        
        if ((soup && mainDish && salads && drink) || (mainDish && drink)) {
            isComboValid = true; 
        }

        if (Object.values(result).some(v => v !== '')) {
            checkoutPanel.hidden = false; 
        } else {
            checkoutPanel.hidden = true;
        }

        if (isComboValid) {
            checkoutBtn.classList.remove('disabled');
        } else {
            checkoutBtn.classList.add('disabled');
        }
    }

    const handleClickBtn = function(event) {
        const btn = event.target;
        const keyword = btn.dataset.dish;
        const parentKey = btn.closest('.card_out').dataset.dish;  
        const dish = DISHES.find((el) => el.keyword === keyword);

        if (!dish) return;
        if (result[parentKey] === keyword) {
            result[parentKey] = '';
            btn.closest('.card_out').classList.remove('selected');
        } else {
            result[parentKey] = keyword;
            document.querySelectorAll(`[data-dish="${parentKey}"] .card_out`)
                .forEach((card) => card.classList.remove('selected'));
            btn.closest('.card_out').classList.add('selected');
        }
        saveOrderAndUpdatePanel();
    };

    for (let i = 0; i < sortedDishes.length; i++) {
        const {image, price, name, count, keyword, category, kind} = sortedDishes[i];
        const foodCard = templateContent.cloneNode(true); 

        foodCard.querySelector('img').src = image;
        foodCard.querySelector('.dish__price').textContent = price + '₽';
        foodCard.querySelector('.dish__name').textContent = name;
        foodCard.querySelector('.dish__weight').textContent = count;
        foodCard.querySelector('.card_out').dataset.kind = kind;
        
        const btn = foodCard.querySelector('.dish__btn');
        btn.dataset.dish = keyword;
        btn.addEventListener('click', handleClickBtn);
        foodCard.querySelector('.card_out').dataset.dish = category;

        if (result[category] === keyword) {
            foodCard.querySelector('.card_out').classList.add('selected');
        }

        document.querySelector(`[data-dish="${category}"]`).appendChild(foodCard);
    }
    const filterButtons = document.querySelectorAll('.filter-btn');
    filterButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            const parentFilters = this.closest('.filters');
            const wasActive = this.classList.contains('active');
            parentFilters.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            const dishesContainer = parentFilters.nextElementSibling;
            const cards = dishesContainer.querySelectorAll('.card_out');

            if (wasActive) {
                cards.forEach(card => card.classList.remove('hidden-filter'));
            } else {
                this.classList.add('active');
                const filterKind = this.dataset.kind;
                cards.forEach(card => {
                    if (card.dataset.kind === filterKind) card.classList.remove('hidden-filter');
                    else card.classList.add('hidden-filter');
                });
            }
        });
    });
    saveOrderAndUpdatePanel();
}
document.addEventListener('DOMContentLoaded', loadDishes);