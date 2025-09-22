// Updated Todo App with Tailwind CSS and Fixed DELETE_TODO Reducer
// This app integrates all React concepts from our classes:
// - Basic: useState, Event Handling.
// - Intermediate: Props, Controlled Forms, Lists & Keys, Conditional Rendering, useEffect, Routing.
// - Advanced: Fetching Data (Axios), CRUD (JSONPlaceholder), useContext & Context API, Custom Hooks, Redux Basics.
// Tailwind CSS is used for modern, responsive styling.
// Fix: Corrected DELETE_TODO case in todoReducer to use action.payload instead of undefined 'id'.

// Setup: Install dependencies: npm install axios react-router-dom redux react-redux tailwindcss
// Tailwind Config: Ensure tailwind.config.js scans src/**/*.{js,jsx,ts,tsx}.
// index.css: Add Tailwind directives (@tailwind base; @tailwind components; @tailwind utilities;).

import React, { useState, useEffect, createContext, useContext } from 'react'; // Basic/Intermediate/Advanced: Hooks for state, effects, Context.
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom'; // Intermediate: React Router.
import axios from 'axios'; // Advanced: Axios for HTTP requests.
import { createStore } from 'redux'; // Advanced: Redux store.
import { Provider, useSelector, useDispatch } from 'react-redux'; // Advanced: React-Redux.

// Advanced: Redux - Reducer for managing todos globally.
const initialState = { todos: [] };

function todoReducer(state = initialState, action) {
  switch (action.type) {
    case 'SET_TODOS':
      return { ...state, todos: action.payload }; // Set todos array.
    case 'ADD_TODO':
      return { ...state, todos: [action.payload, ...state.todos] }; // Add new todo.
    case 'UPDATE_TODO':
      return {
        ...state,
        todos: state.todos.map(todo =>
          todo.id === action.payload.id ? action.payload : todo // Update specific todo.
        ),
      };
    case 'DELETE_TODO':
      return {
        ...state,
        todos: state.todos.filter(todo => todo.id !== action.payload), // FIXED: Use action.payload instead of undefined 'id'.
      };
    default:
      return state;
  }
}

// Advanced: Create Redux store.
const store = createStore(todoReducer);

// Advanced: Custom Hook - useFetch for reusable data fetching.
function useFetch(url) {
  const [data, setData] = useState(null); // Basic: Store fetched data.
  const [loading, setLoading] = useState(true); // Track loading.
  const [error, setError] = useState(null); // Track errors.

  // Intermediate: useEffect for fetching data.
  useEffect(() => {
    axios.get(url) // Advanced: Axios GET.
      .then(response => {
        setData(response.data);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, [url]); // Run when URL changes.

  return { data, loading, error };
}

// Advanced: Context API - Theme context for light/dark mode.
const ThemeContext = createContext();

function ThemeProvider({ children }) { // Intermediate: Props - children.
  const [theme, setTheme] = useState('light'); // Basic: State for theme.

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

// Intermediate/Basic: TodoItem - Child component for each todo.
function TodoItem({ todo }) { // Intermediate: Props.
  const dispatch = useDispatch(); // Advanced: Redux dispatch.
  const { theme } = useContext(ThemeContext); // Advanced: Theme access.

  // Basic: Event Handling - Toggle completion (CRUD Update).
  const handleToggle = () => {
    // For locally created todos, update immediately
    if (todo.id > 200) { // Locally created todos have IDs > 200
      dispatch({ type: 'UPDATE_TODO', payload: { ...todo, completed: !todo.completed } });
    } else {
      // For API todos, try API call but fallback to local update
      axios.put(`https://jsonplaceholder.typicode.com/todos/${todo.id}`, {
        ...todo,
        completed: !todo.completed,
      })
        .then(response => {
          dispatch({ type: 'UPDATE_TODO', payload: response.data });
        })
        .catch(() => {
          // Fallback to local update if API fails
          dispatch({ type: 'UPDATE_TODO', payload: { ...todo, completed: !todo.completed } });
        });
    }
  };

  // Basic: Event Handling - Delete todo (CRUD Delete).
  const handleDelete = () => {
    // For locally created todos, delete immediately
    if (todo.id > 200) { // Locally created todos have IDs > 200
      dispatch({ type: 'DELETE_TODO', payload: todo.id });
    } else {
      // For API todos, try API call but always delete locally
      axios.delete(`https://jsonplaceholder.typicode.com/todos/${todo.id}`)
        .then(() => {
          dispatch({ type: 'DELETE_TODO', payload: todo.id });
        })
        .catch(() => {
          // Even if API fails, delete locally
          dispatch({ type: 'DELETE_TODO', payload: todo.id });
        });
    }
  };

  return (
    <li
      className={`flex justify-between items-center p-4 border-b ${
        theme === 'light' ? 'bg-gray-50' : 'bg-gray-800'
      }`} // Tailwind: Flex layout, conditional background.
    >
      <span
        onClick={handleToggle} // Basic: Click to toggle.
        className={`cursor-pointer ${
          todo.completed
            ? 'line-through text-gray-500'
            : theme === 'light' ? 'text-black' : 'text-white'
        }`} // Tailwind: Conditional strikethrough/color.
      >
        {todo.title}
      </span>
      <button
        onClick={handleDelete}
        className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600" // Tailwind: Red button.
      >
        Delete
      </button>
    </li>
  );
}

// Intermediate: TodoList - Main component for todo UI.
function TodoList() {
  const [newTodo, setNewTodo] = useState(''); // Basic: State for input.
  const dispatch = useDispatch(); // Advanced: Redux dispatch.
  const todos = useSelector(state => state.todos); // Advanced: Redux selector.
  const { theme, setTheme } = useContext(ThemeContext); // Advanced: Theme access.

  // Advanced: Custom hook for fetching todos (CRUD Read).
  const { data, loading, error } = useFetch('https://jsonplaceholder.typicode.com/todos?_limit=5');

  // Intermediate: useEffect to sync fetched data with Redux.
  useEffect(() => {
    if (data) {
      dispatch({ type: 'SET_TODOS', payload: data });
    }
  }, [data, dispatch]);

  // Basic: Event Handling - Add todo (CRUD Create).
  const addTodo = () => {
    if (!newTodo.trim()) return; // Validate: No empty todos.
    
    // Create a new todo with a unique local ID
    const newTodoItem = {
      id: Date.now(), // Use timestamp for unique local ID
      title: newTodo,
      completed: false,
      userId: 1
    };
    
    // Add to Redux store immediately
    dispatch({ type: 'ADD_TODO', payload: newTodoItem });
    setNewTodo('');
    
    // Try to save to API (but don't wait for it)
    axios.post('https://jsonplaceholder.typicode.com/todos', {
      title: newTodo,
      completed: false,
    })
      .then(response => {
        // Update with API response if successful
        dispatch({ type: 'UPDATE_TODO', payload: { ...newTodoItem, id: response.data.id } });
      })
      .catch(() => {
        // Keep the local version if API fails
        console.log('API save failed, keeping local version');
      });
  };

  return (
    <div
      className={`min-h-screen p-6 ${
        theme === 'light' ? 'bg-gray-100 text-black' : 'bg-gray-900 text-white'
      }`} // Tailwind: Full-height, conditional theme.
    >
      <div className="max-w-2xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Todo List</h1> {/* Tailwind: Large title. */}
          <button
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
          >
            {theme === 'light' ? 'Dark' : 'Light'} Mode
          </button>
        </div>

        {/* Basic: Controlled Form - Add new todo. */}
        <div className="mb-6">
          <div className="flex gap-2">
            <input
              type="text"
              value={newTodo}
              onChange={(e) => setNewTodo(e.target.value)}
              placeholder="Add a new todo..."
              className="flex-1 px-4 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              onKeyPress={(e) => e.key === 'Enter' && addTodo()}
            />
            <button
              onClick={addTodo}
              className="bg-green-500 text-white px-6 py-2 rounded hover:bg-green-600"
            >
              Add Todo
            </button>
          </div>
        </div>

        {/* Intermediate: Conditional Rendering - Loading state. */}
        {loading && (
          <div className="text-center py-8">
            <div className="text-lg">Loading todos...</div>
          </div>
        )}

        {/* Intermediate: Conditional Rendering - Error state. */}
        {error && (
          <div className="text-center py-8 text-red-500">
            <div className="text-lg">Error: {error}</div>
          </div>
        )}

        {/* Intermediate: Lists & Keys - Render todos. */}
        {!loading && !error && (
          <ul className="space-y-2">
            {todos.map(todo => (
              <TodoItem key={todo.id} todo={todo} />
            ))}
          </ul>
        )}

        {/* Show empty state when no todos */}
        {!loading && !error && todos.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <div className="text-lg">No todos yet. Add one above!</div>
          </div>
        )}
      </div>
    </div>
  );
}

// Main App component with all providers.
function App() {
  return (
    <Provider store={store}>
      <ThemeProvider>
        <Router>
          <div className="App">
            <Routes>
              <Route path="/" element={<TodoList />} />
            </Routes>
          </div>
        </Router>
      </ThemeProvider>
    </Provider>
  );
}

export default App;
