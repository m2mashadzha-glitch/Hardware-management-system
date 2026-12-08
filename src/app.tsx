import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';

interface Todo {
  id: number | string;
  name: string;
}

export default function App() {
  const [todos, setTodos] = useState<Todo[]>([]);

  useEffect(() => {
    async function getTodos() {
      const { data, error } = await supabase.from('todos').select();

      if (!error && data) {
        setTodos(data as Todo[]);
      }
    }

    getTodos();
  }, []);

  return (
    <ul>
      {todos.map((todo) => (
        <li key={todo.id}>{todo.name}</li>
      ))}
    </ul>
  );
}