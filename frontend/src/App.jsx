import { useState, useEffect, useRef } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import './App.css';

function App() {
  const [logs, setLogs] = useState([]);
  const [chartData, setChartData] = useState([]);
  
  // THE FIX, PART 1: Store the running counts in a ref.
  // This allows us to update it frequently without causing re-renders.
  const logCountsRef = useRef({ INFO: 0, WARNING: 0, ERROR: 0, CRITICAL: 0, DEBUG: 0 });
  const socketRef = useRef(null);

  useEffect(() => {
    if (!socketRef.current) {
      socketRef.current = new WebSocket('ws://localhost:8000/ws/log');
      socketRef.current.onopen = () => console.log('WebSocket connection established.');
      
      socketRef.current.onmessage = (event) => {
        const newLog = JSON.parse(event.data);
        
        
        // Update the visible log list (this is a state, so it will cause a re-render)
        setLogs(prevLogs => [newLog, ...prevLogs].slice(0, 50));
        
        // Update the counts in our ref (this does NOT cause a re-render)
        logCountsRef.current[newLog.level] = (logCountsRef.current[newLog.level] || 0) + 1;
      };

      socketRef.current.onerror = (error) => console.error('WebSocket error:', error);
      socketRef.current.onclose = () => console.warn('WebSocket connection closed.');
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
    };
  }, []);

  // THE FIX, PART 2: The timer's useEffect now has NO dependencies.
  // It will set up the interval ONCE and let it run.
  useEffect(() => {
    const interval = setInterval(() => {
      const time = new Date().toLocaleTimeString();

      // Create a new data point using the current values from the ref
      const newDataPoint = {
        time,
        ...logCountsRef.current
      };
      
      setChartData(prevData => [...prevData, newDataPoint].slice(-30));
    }, 2000); // Update chart every 2 seconds

    return () => clearInterval(interval);
  }, []); // Empty dependency array means this runs only once!

  return (
    // The JSX is the same as the last "fancy" version
    <div className="dashboard-container">
      <header>
        <h1>Real-Time Log Dashboard</h1>
      </header>
      
      <main className="main-content">
        <div className="chart-section">
          <h2>Log Level Frequency</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#444" />
              <XAxis dataKey="time" stroke="#ccc" />
              <YAxis allowDecimals={false} stroke="#ccc" />
              <Tooltip contentStyle={{ backgroundColor: '#282c34', border: '1px solid #61dafb' }} />
              <Legend />
              <Line type="monotone" dataKey="ERROR" stroke="#e74c3c" strokeWidth={2} isAnimationActive={false}/>
              <Line type="monotone" dataKey="WARNING" stroke="#f39c12" strokeWidth={2} isAnimationActive={false}/>
              <Line type="monotone" dataKey="INFO" stroke="#3498db" strokeWidth={2} isAnimationActive={false}/>
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="log-section">
          <h2>Live Log Stream</h2>
          <div className="log-box">
            {logs.map((log, index) => (
              <p key={index} className={`log-level-${log.level.toLowerCase()}`}>
                <strong>[{log.timestamp}]</strong> - <strong>{log.level}</strong> - {log.message}
              </p>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;