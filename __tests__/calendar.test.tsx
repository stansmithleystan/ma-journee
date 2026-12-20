import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Calendar } from '../src/calendar';

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

const press = (r: ReactTestRenderer.ReactTestRenderer, label: string) =>
  ReactTestRenderer.act(() => {
    r.root.find(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function').props.onPress();
  });
const texts = (r: ReactTestRenderer.ReactTestRenderer) =>
  r.root.findAll(n => (n.type as unknown) === 'Text').map(n => [n.props.children].flat().join(''));

test('le calendrier permet de choisir un jour lointain', async () => {
  const onPick = jest.fn();
  let r!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(() => {
    r = ReactTestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <Calendar value="2026-12-20" now="2026-12-20" marked={new Set(['2026-12-24'])} onPick={onPick} onClose={() => {}} />
      </SafeAreaProvider>,
    );
  });
  expect(texts(r)).toContain('Décembre 2026');

  for (let i = 0; i < 3; i++) {
    await press(r, 'Année précédente');
  }
  await press(r, 'Mois précédent');
  expect(texts(r)).toContain('Novembre 2023');

  await press(r, 'mardi 14 novembre');
  expect(onPick).toHaveBeenCalledWith('2023-11-14');

  await press(r, 'Mois suivant');
  await press(r, 'Année suivante');
  expect(texts(r)).toContain('Décembre 2024');
});
