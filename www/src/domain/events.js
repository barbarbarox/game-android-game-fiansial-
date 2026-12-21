/**
 * events.js — Typed Domain Events for Life Journey (v7).
 * Pure pub/sub event bus with zero DOM or Phaser dependencies.
 */

const subscribers = new Map();

export const DOMAIN_EVENTS = {
  FUEL_CHANGED: 'fuelChanged',
  CASH_CHANGED: 'cashChanged',
  SAVINGS_CHANGED: 'savingsChanged',
  ENERGY_CHANGED: 'energyChanged',
  INVENTORY_CHANGED: 'inventoryChanged',
  BACKPACK_CHANGED: 'backpackChanged',
  MAP_CHANGED: 'mapChanged',
  MISSION_CHANGED: 'missionChanged',
  TIME_CHANGED: 'timeChanged',
  // Tutorial & Interaction Events
  PLAYER_MOVED: 'playerMoved',
  DIALOGUE_OPENED: 'dialogueOpened',
  ALLOWANCE_GRANTED: 'allowanceGranted',
  ACTIVITY_COMPLETED: 'activityCompleted',
  BUDGET_SET: 'budgetSet',
  SAVINGS_DEPOSITED: 'savingsDeposited',
  PURCHASE_COMPLETED: 'purchaseCompleted',
  ITEM_USED: 'itemUsed',
  VEHICLE_MOUNTED: 'vehicleMounted',
  REFUELED: 'refueled',
  BACKPACK_OPENED: 'backpackOpened',
  TUTORIAL_STEP_CHANGED: 'tutorialStepChanged',
  TUTORIAL_COMPLETED: 'tutorialCompleted',
  // v7 Events — Stats, Affinity, Masjid Blessing, Story, Life Stage, Audio
  STATS_CHANGED: 'statsChanged',
  AFFINITY_CHANGED: 'affinityChanged',
  GIFT_GIVEN: 'giftGiven',
  BLESSING_ACTIVATED: 'blessingActivated',
  BLESSING_TRIGGERED: 'blessingTriggered',
  STORY_STARTED: 'storyStarted',
  STORY_COMPLETED: 'storyCompleted',
  LIFE_STAGE_CHANGED: 'lifeStageChanged',
  HOUSING_CHANGED: 'housingChanged',
  CAREER_CHANGED: 'careerChanged',
  AUDIO_SETTING_CHANGED: 'audioSettingChanged'
};

export function subscribe(eventType, handler) {
  if (typeof handler !== 'function') {
    throw new TypeError(`Handler for ${eventType} must be a function`);
  }
  if (!subscribers.has(eventType)) {
    subscribers.set(eventType, new Set());
  }
  const handlers = subscribers.get(eventType);
  handlers.add(handler);

  return function unsubscribe() {
    handlers.delete(handler);
    if (handlers.size === 0) {
      subscribers.delete(eventType);
    }
  };
}

export function emit(eventType, payload) {
  if (!subscribers.has(eventType)) return;
  const handlers = subscribers.get(eventType);
  for (const handler of Array.from(handlers)) {
    try {
      handler(payload);
    } catch (err) {
      console.error(`[DomainEvents] Error in handler for ${eventType}:`, err);
    }
  }
}

export function getSubscribersCount(eventType) {
  return subscribers.has(eventType) ? subscribers.get(eventType).size : 0;
}

export function getRegisteredEventTypes() {
  return Array.from(subscribers.keys());
}

export function clearSubscribers() {
  subscribers.clear();
}
