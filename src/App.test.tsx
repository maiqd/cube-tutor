import { render, screen } from '@testing-library/react';
import App from './App';

// jsdom has no WebGL/ResizeObserver; the 3D scene is covered by e2e/scene.spec.ts.
vi.mock('./ui/scene/CubeScene', () => ({ CubeScene: () => <div data-testid="cube-scene" /> }));

test('app renders the title', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /cube tutor/i })).toBeInTheDocument();
});
