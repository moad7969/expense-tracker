// "Active now" for the hosted demo, which has no PHP server.
//
// Every open tab joins a shared channel on a free public MQTT broker and announces its random
// visitor id every 15 seconds. Everyone listening counts the distinct ids heard in the last
// 45 seconds, so people on the welcome page and logged-in users are all counted.
// Only a random id is sent: no names, no expenses.
import mqtt from 'mqtt';

// VITE_PRESENCE_BROKER lets us point the app at a local broker when testing.
const BROKERS = import.meta.env.VITE_PRESENCE_BROKER
  ? [import.meta.env.VITE_PRESENCE_BROKER]
  : ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt', 'wss://test.mosquitto.org:8081'];
const BASE = 'cpit405-expense-tracker-moad7969';
const PRESENCE_TOPIC = `${BASE}/presence`; // "I'm here" announcements
const HELLO_TOPIC = `${BASE}/hello`; // "who is here?" sent by someone who just arrived

const BEAT_MS = 15000;
const ACTIVE_MS = 45000;

// Calls onCount(number) whenever the count changes. Returns a function that stops everything.
export function startPresence(visitorId, onCount) {
  const seen = new Map([[visitorId, Date.now()]]); // visitor id -> last time we heard it
  let client = null;
  let brokerIndex = 0;
  let last = -1;
  let stopped = false;

  function report() {
    const cutoff = Date.now() - ACTIVE_MS;
    for (const [id, time] of seen) {
      if (time < cutoff) seen.delete(id);
    }
    if (seen.size !== last) {
      last = seen.size;
      onCount(last);
    }
  }

  function announce() {
    // Hidden tabs stay quiet, so they drop off the count after 45 seconds.
    if (document.visibilityState !== 'visible') return;
    seen.set(visitorId, Date.now());
    if (client?.connected) client.publish(PRESENCE_TOPIC, visitorId);
    report();
  }

  function connect() {
    client = mqtt.connect(BROKERS[brokerIndex], { connectTimeout: 8000, reconnectPeriod: 4000 });

    client.on('connect', () => {
      client.subscribe([PRESENCE_TOPIC, HELLO_TOPIC], () => {
        announce();
        client.publish(HELLO_TOPIC, visitorId); // ask everyone to announce themselves right away
      });
    });

    client.on('message', (topic, payload) => {
      const id = payload.toString();
      if (!/^[A-Za-z0-9_-]{8,64}$/.test(id)) return;
      seen.set(id, Date.now());
      if (topic === HELLO_TOPIC && id !== visitorId) announce();
      report();
    });

    // If this broker keeps failing, try the next one.
    let failures = 0;
    client.on('error', () => {
      if (++failures >= 2 && !stopped && brokerIndex < BROKERS.length - 1) {
        client.end(true);
        brokerIndex += 1;
        connect();
      }
    });
  }

  connect();
  const timer = setInterval(announce, BEAT_MS);
  const cleaner = setInterval(report, 5000);
  document.addEventListener('visibilitychange', announce);
  report();

  return () => {
    stopped = true;
    clearInterval(timer);
    clearInterval(cleaner);
    document.removeEventListener('visibilitychange', announce);
    client?.end(true);
  };
}
