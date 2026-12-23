import { populateDays, renderMenu } from './menu-view.js';
import './style.css';

const menuSection = document.querySelector('#menu-section');
const emptyState = document.querySelector('#empty-state');
const emptyMessage = document.querySelector('#empty-message');
const daySelect = document.querySelector('#day-select');
const menuSummary = document.querySelector('#menu-summary');
const menuContent = document.querySelector('#menu-content');
const fullscreenButton = document.querySelector('#fullscreen-button');
const fullscreenLabel = document.querySelector('#fullscreen-label');
const fullscreenStatus = document.querySelector('#fullscreen-status');
const fullscreenSupported = document.fullscreenEnabled
  && typeof menuSection.requestFullscreen === 'function'
  && typeof document.exitFullscreen === 'function';

let displayedMenu;
let hasManuallySelectedDay = false;

fullscreenButton.disabled = true;
if (!fullscreenSupported) {
  fullscreenStatus.textContent = 'Tela cheia não é compatível com este navegador.';
  fullscreenStatus.hidden = false;
}

fullscreenButton.addEventListener('click', async () => {
  fullscreenStatus.hidden = true;
  try {
    if (document.fullscreenElement === menuSection) {
      await document.exitFullscreen();
    } else {
      await menuSection.requestFullscreen();
    }
  } catch (error) {
    console.error('Não foi possível alternar para tela cheia.', error);
    fullscreenStatus.textContent = 'Não foi possível alterar o modo de tela cheia.';
    fullscreenStatus.hidden = false;
  }
});

document.addEventListener('fullscreenchange', () => {
  const isFullscreen = document.fullscreenElement === menuSection;
  fullscreenButton.setAttribute('aria-pressed', String(isFullscreen));
  fullscreenLabel.textContent = isFullscreen ? 'Sair da tela cheia' : 'Tela cheia';
  if (!isFullscreen) fullscreenStatus.hidden = true;
});

daySelect.addEventListener('change', () => {
  hasManuallySelectedDay = true;
  if (displayedMenu) renderSelectedMenu();
});

async function refreshMenu() {
  try {
    const response = await fetch('/api/menu', { cache: 'no-store' });
    const result = await response.json();
    if (!response.ok) {
      if (response.status === 404) {
        displayedMenu = undefined;
        menuSection.hidden = true;
        menuContent.replaceChildren();
        daySelect.replaceChildren();
        daySelect.disabled = true;
        fullscreenButton.disabled = true;
        showEmptyState(result.error || 'Ainda não há cardápio publicado.');
        return;
      }
      throw new Error(result.error || 'Não foi possível carregar o cardápio.');
    }
    if (!result || !Array.isArray(result.days) || !Array.isArray(result.categories)) {
      throw new Error('Os dados do cardápio estão incompletos.');
    }
    const today = getCurrentDay(result.days);
    const preferredDay = hasManuallySelectedDay && result.days.includes(daySelect.value)
      ? daySelect.value
      : today;
    const menuChanged = JSON.stringify(result) !== JSON.stringify(displayedMenu);
    const dayChanged = daySelect.value !== preferredDay;
    if (!menuChanged && !dayChanged) return;

    displayedMenu = result;
    populateDays(displayedMenu.days, daySelect, preferredDay);
    renderSelectedMenu();
  } catch (error) {
    if (displayedMenu) {
      console.error('Não foi possível atualizar o cardápio da TV.', error);
    } else {
      showEmptyState(error instanceof Error
        ? error.message
        : 'Não foi possível carregar o cardápio.');
    }
  }
}

void refreshMenu();
window.setInterval(() => void refreshMenu(), 30_000);

function renderSelectedMenu() {
  const day = daySelect.value;
  if (!day) {
    menuSection.hidden = true;
    menuContent.replaceChildren();
    fullscreenButton.disabled = true;
    showEmptyState('Não há dias disponíveis neste cardápio.');
    return;
  }
  renderMenu(displayedMenu, day, menuSummary, menuContent);
  menuSection.hidden = false;
  fullscreenButton.disabled = !fullscreenSupported;
  emptyState.hidden = true;
}

function showEmptyState(message) {
  emptyMessage.textContent = message;
  emptyState.hidden = false;
}

function getCurrentDay(days) {
  const today = normalize(new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
  }).format(new Date())).replace(/-feira$/, '');
  return days.find((day) => normalize(day).replace(/-feira$/, '').startsWith(today))
    || days[0];
}

function normalize(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}
