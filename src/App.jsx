
import './App.css';

function App() {
  return (
    <div className="app">

      {/* Sidebar */}
      <aside className="sidebar">
        <h2>IT Support</h2>

        <nav>
          <a className="active" href="#">Dashboard</a>
          <a href="#">My Tickets</a>
          <a href="#">Create Ticket</a>
          <a href="#">Users</a>
          <a href="#">Settings</a>
        </nav>
      </aside>

      {/* Main content */}
      <main className="main-content">

        <header className="header">
          <h1>IT Support Dashboard</h1>
          <p>Welcome to IT Support System</p>
        </header>

        {/* Statistics */}
        <section className="stats">

          <div className="stat-card">
            <h3>Total Tickets</h3>
            <p>120</p>
          </div>

          <div className="stat-card">
            <h3>Open Tickets</h3>
            <p>35</p>
          </div>

          <div className="stat-card">
            <h3>In Progress</h3>
            <p>10</p>
          </div>

          <div className="stat-card">
            <h3>Resolved</h3>
            <p>60</p>
          </div>

          <div className="stat-card">
            <h3>Pending Tickets</h3>
            <p>15</p>
          </div>

        </section>

        {/* Recent tickets */}
        <section className="tickets">
          <h2>Recent Tickets</h2>

          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Title</th>
                <th>Category</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              <tr>
                <td>#001</td>
                <td>Internet Connection Problem</td>
                <td>Network</td>
                <td>Open</td>
              </tr>

              <tr>
                <td>#002</td>
                <td>Printer Not Working</td>
                <td>Hardware</td>
                <td>In Progress</td>
              </tr>

              <tr>
                <td>#003</td>
                <td>Software Installation</td>
                <td>Software</td>
                <td>Resolved</td>
              </tr>

              <tr>
                <td>#004</td>
                <td>Email Login Problem</td>
                <td>Account</td>
                <td>Pending</td>
              </tr>
            </tbody>
          </table>
        </section>

      </main>
    </div>
  );
}

export default App;
