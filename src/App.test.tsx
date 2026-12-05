import { render, screen } from '@testing-library/react';
import App from './App';

test('app renders the title', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /cube tutor/i })).toBeInTheDocument();
});