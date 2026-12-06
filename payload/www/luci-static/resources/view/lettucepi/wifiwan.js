'use strict';
'require view';
'require rpc';
'require poll';
'require ui';
'require chester-ui.settings as kit';

const get = rpc.declare({ object: 'chester.wifiwan', method: 'status', expect: {} });
const scan = rpc.declare({ object: 'chester.wifiwan', method: 'scan', params: ['radio'], expect: {} });
const configure = rpc.declare({ object: 'chester.wifiwan', method: 'configure',
  params: ['enabled', 'radio', 'ssid', 'bssid', 'security', 'key', 'keep_key', 'hidden'], expect: {} });
const confirm = rpc.declare({ object: 'chester.wifiwan', method: 'confirm', params: ['id'], expect: {} });

const securityNames = { psk2: 'WPA2', sae: 'WPA3', 'sae-mixed': 'WPA2/WPA3', none: 'Open' };

function select(options, value) {
  const input = E('select', {}, options.map(([id, label]) => E('option', { value: id }, [label])));
  input.value = value;
  return input;
}

function bandLabel(band) {
  const bands = { '2g': '2.4 GHz', 2: '2.4 GHz', '5g': '5 GHz', 5: '5 GHz', '6g': '6 GHz', 6: '6 GHz' };
  return bands[band] || 'Unknown band';
}

function metric(label, placeholder, icon) {
  const card = kit.stat(label, placeholder, icon);
  card.classList.add('ww-stat');
  const value = card.querySelector('strong');
  const detail = E('small', { class: 'ww-status', hidden: true });
  value.parentNode.appendChild(detail);
  return { card, value, detail };
}

return view.extend({
  load() { return get(); },

  render(status) {
    const config = status.config || {};
    this.pending = null;
    this.busy = false;
    this.confirming = false;
    this.scanning = false;

    const radios = (status.radios || []).filter(radio => radio.enabled && radio.station_supported);
    const preferred = radios.find(radio => radio.name === config.radio) ||
      radios.find(radio => radio.band === '5g') || radios[0];
    this.enabled = E('input', { type: 'checkbox' });
    this.enabled.checked = !!config.enabled;
    this.radio = select(radios.map(radio => [radio.name, `${bandLabel(radio.band)} radio`]), preferred?.name || '');
    this.ssid = E('input', { type: 'text', value: config.ssid || '', maxlength: 32, autocomplete: 'off' });
    this.security = select([
      ['psk2', 'WPA2 Personal'], ['sae', 'WPA3 Personal'], ['sae-mixed', 'WPA2/WPA3 Personal'], ['none', 'Open network'],
    ], config.security || 'psk2');
    this.key = E('input', { type: 'password', autocomplete: 'new-password',
      placeholder: config.has_key ? 'Leave blank to keep saved password' : 'Enter Wi-Fi password' });
    this.hidden = E('input', { type: 'checkbox' });
    this.hidden.checked = !!config.hidden;
    this.hiddenControl = kit.toggle('Hidden network', this.hidden);
    this.hiddenControl.hidden = !this.hidden.checked;

    this.upstream = metric('Upstream', 'Disconnected', 'wifi');
    this.signal = metric('Signal', '—', 'cellular');
    this.address = metric('IPv4 address', '—', 'router');
    this.message = E('p', { class: 'st-muted ww-feedback', role: 'status' });
    this.scanMessage = E('p', { class: 'st-muted ww-feedback', role: 'status' }, ['Scan for nearby networks, or enter a network name.']);
    this.list = E('div', { class: 'ww-list' });

    this.scanButton = kit.button('Scan', ui.createHandlerFn(this, this.scanNetworks), { class: 'st-button ww-scan' });
    this.connectButton = kit.button('Save & Connect', ui.createHandlerFn(this, () => this.applySettings(false)));
    this.disconnectButton = kit.button('Disconnect', ui.createHandlerFn(this, () => this.applySettings(true)),
      { class: 'st-button secondary ww-disconnect' });
    this.radio.addEventListener('change', () => {
      this.list.replaceChildren();
      this.feedback(this.scanMessage, 'Scan this radio for nearby networks.');
    });
    this.ssid.addEventListener('input', () => {
      this.hiddenControl.hidden = !this.ssid.value && !this.hidden.checked;
      this.list.querySelectorAll('input[type=radio]').forEach(input => { input.checked = false; });
    });

    const show = kit.button('Show', () => {
      const reveal = this.key.type === 'password';
      this.key.type = reveal ? 'text' : 'password';
      show.textContent = reveal ? 'Hide' : 'Show';
      show.setAttribute('aria-label', reveal ? 'Hide Wi-Fi password' : 'Show Wi-Fi password');
      show.setAttribute('aria-pressed', String(reveal));
    }, { class: 'st-button secondary ww-show', 'aria-label': 'Show Wi-Fi password', 'aria-pressed': 'false' });
    const passwordField = kit.field('Password', this.key);
    const passwordControl = E('div', { class: 'ww-key' });
    passwordField.replaceChild(passwordControl, this.key);
    passwordControl.appendChild(this.key);
    passwordControl.appendChild(show);

    const discovery = kit.card('Available networks', null, [this.list, this.scanMessage]);
    discovery.classList.add('ww-discovery');
    discovery.firstElementChild.appendChild(this.scanButton);
    const settings = kit.card('Connection settings', null, [
      kit.toggle('Enable WiFi as WAN', this.enabled),
      kit.field('Radio', this.radio), kit.field('Network name', this.ssid), kit.field('Security', this.security),
      passwordField, this.hiddenControl, this.message,
    ]);
    settings.classList.add('ww-form');

    const footer = E('div', { class: 'st-footer ww-footer' }, [
      this.disconnectButton, this.connectButton,
      E('a', { class: 'ww-failover', href: L.url('admin', 'network', 'failover') }, ['Manage Failover']),
    ]);
    const page = kit.sheet([
      E('link', { rel: 'stylesheet', href: L.resource('chester-ui/wifiwan-theme.css') + '?v=2' }),
      kit.head('WiFi as WAN', 'Use another Wi-Fi network as an internet connection.', 'wifi'),
      E('div', { class: 'st-summary' }, [this.upstream.card, this.signal.card, this.address.card]),
      E('div', { class: 'st-columns ww-columns' }, [discovery, settings]),
      footer,
    ], 'st-wifiwan');
    this.update(status);
    poll.add(() => this.refresh(), 3);
    return page;
  },

  feedback(element, message, error = false) {
    element.textContent = message;
    element.classList.toggle('is-error', error);
  },

  async scanNetworks() {
    if (this.scanning || this.busy) return;
    this.scanning = true;
    this.scanButton.disabled = true;
    this.feedback(this.scanMessage, 'Scanning…');
    try {
      const result = await scan(this.radio.value);
      if (!result.success) throw new Error(result.error || 'Scan failed.');
    } catch (error) {
      this.scanning = false;
      this.scanButton.disabled = false;
      this.feedback(this.scanMessage, error.message, true);
    }
  },

  drawNetworks(result) {
    const networks = (result.networks || []).filter(network => network.ssid)
      .sort((left, right) => right.signal - left.signal);
    this.list.replaceChildren(...networks.map(network => {
      const name = network.ssid;
      const pick = E('input', { type: 'radio', name: 'wifiwan-upstream', 'aria-label': `Use ${name}` });
      // LuCI's E() would turn a false disabled attribute into disabled="false".
      pick.disabled = network.security === 'unsupported';
      pick.addEventListener('change', () => {
        this.ssid.value = network.ssid;
        this.security.value = network.security;
        this.hidden.checked = false;
        this.hiddenControl.hidden = true;
        this.enabled.checked = true;
        this.key.value = '';
      });
      pick.checked = network.ssid === this.ssid.value && network.security === this.security.value && !pick.disabled;
      return E('label', { class: 'ww-network', title: `${network.signal} dBm · Ch ${network.channel}` }, [
        kit.icon('wifi'),
        E('span', { class: 'ww-network-info' }, [
          E('strong', {}, [name]), E('span', { class: 'st-muted' }, [`${securityNames[network.security] || 'Unsupported security'} · ${bandLabel(network.band)}`]),
        ]),
        pick,
      ]);
    }));
    this.feedback(this.scanMessage, networks.length ? 'Select a network to fill in its connection settings.' :
      'No networks found. Try another radio or enter a network name.');
  },

  async applySettings(disconnect) {
    if (this.busy) return;
    this.busy = true;
    this.connectButton.disabled = true;
    this.disconnectButton.disabled = true;
    try {
      const result = await configure(disconnect || !this.enabled.checked ? '0' : '1', this.radio.value,
        this.ssid.value, '', this.security.value, this.key.value, '1', this.hidden.checked ? '1' : '0');
      if (!result.success) throw new Error(result.error || 'Could not apply WiFi as WAN.');
      this.pending = result.id;
      this.key.value = '';
      this.feedback(this.message, 'Applying… Keep this page open to confirm the connection. An unconfirmed change rolls back.');
    } catch (error) {
      this.busy = false;
      this.connectButton.disabled = false;
      this.disconnectButton.disabled = false;
      this.feedback(this.message, error.message, true);
    }
  },

  async refresh() {
    try {
      this.update(await get());
    } catch (error) {
      if (this.pending) this.feedback(this.message, 'Waiting for the router. The previous settings will return if this change cannot be confirmed.');
    }
  },

  update(status) {
    const scanResult = status.scan_result;
    if (this.scanning && scanResult && scanResult.phase !== 'running') {
      this.scanning = false;
      this.scanButton.disabled = false;
      if (scanResult.phase === 'completed') this.drawNetworks(scanResult);
      else this.feedback(this.scanMessage, scanResult.error || 'Scan failed.', true);
    }

    const config = status.config || {};
    const connection = status.connection || {};
    const association = status.association || {};
    const state = connection.ready ? 'Connected' : config.enabled ? 'Connecting' : 'Disconnected';
    this.upstream.value.textContent = config.ssid || state;
    this.upstream.detail.textContent = state;
    this.upstream.detail.hidden = !config.ssid;
    this.upstream.detail.classList.toggle('is-online', !!connection.ready);
    this.signal.value.textContent = association.signal != null ? `${association.signal} dBm` : '—';
    this.signal.detail.textContent = association.frequency ? (association.frequency < 3000 ? '2.4 GHz' : association.frequency < 5925 ? '5 GHz' : '6 GHz') : '';
    this.signal.detail.hidden = !association.frequency;
    this.address.value.textContent = connection.address || '—';
    this.disconnectButton.hidden = !config.enabled;

    const job = status.job;
    if (job && ['queued', 'applying', 'waiting'].includes(job.phase)) {
      this.busy = true;
      this.connectButton.disabled = true;
      this.disconnectButton.disabled = true;
      if (job.id === this.pending && job.phase === 'waiting' && (!config.enabled || connection.ready) && !this.confirming) {
        this.confirming = true;
        confirm(job.id).finally(() => { this.confirming = false; });
      }
      if (!this.pending) this.feedback(this.message, 'A Wi-Fi change is pending confirmation from its original page.');
    } else {
      this.busy = false;
      this.connectButton.disabled = false;
      this.disconnectButton.disabled = false;
      if (this.pending && job?.id === this.pending) {
        this.feedback(this.message, job.phase === 'completed' ? 'WiFi as WAN settings saved.' :
          job.error || 'Previous settings restored.', job.phase !== 'completed');
        this.pending = null;
        this.enabled.checked = !!config.enabled;
      }
    }
  },

  handleSave: null,
  handleSaveApply: null,
  handleReset: null,
});
