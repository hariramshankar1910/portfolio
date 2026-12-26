import { render, screen } from '@testing-library/react';
import App from './App';

test('renders portfolio name, AI-901 certification, and core sections', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /Hariram Shankar G/i })).toBeInTheDocument();
  expect(screen.getAllByText(/Azure AI Fundamentals \(AI-901\)/i).length).toBeGreaterThan(0);
  expect(screen.getAllByText(/MSC Technology/i).length).toBeGreaterThan(0);
  expect(screen.getByText(/Stock Prediction in LSTM Model Using Deep Learning/i)).toBeInTheDocument();
  expect(screen.getAllByText(/Clean Architecture/i).length).toBeGreaterThan(0);
  expect(screen.getAllByText(/Material-UI/i).length).toBeGreaterThan(0);
  expect(screen.getAllByText(/Docker/i).length).toBeGreaterThan(0);
  expect(screen.getByText(/Anna University Regional Campus/i)).toBeInTheDocument();
  expect(screen.getByText(/hariram19102000@gmail\.com/i)).toBeInTheDocument();
  expect(screen.queryByPlaceholderText(/Search names/i)).not.toBeInTheDocument();
});
