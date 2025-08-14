import { useState } from 'react';

function App() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [testCasesText, setTestCasesText] = useState('');
  const [jsonOutput, setJsonOutput] = useState(null);
  const [edgeCases, setEdgeCases] = useState([]);

  const handleJsonImport = (jsonString) => {
    try {
      const data = JSON.parse(jsonString);

      const questionText = data.description?.replace(/<[^>]*>/g, '').trim() || '';
      const answerCode = data.coding?.code || '';
      const sampleCases = (data.testcases || []).filter(tc => tc.isSample);

      const testCaseText = sampleCases.map(tc => `${tc.input} => ${tc.output}`).join('\n');

      setQuestion(questionText);
      setAnswer(answerCode);
      setTestCasesText(testCaseText);

      alert("✅ Problem JSON imported successfully.");
    } catch (err) {
      console.error("❌ Failed to parse problem JSON:", err.message);
      alert("❌ Invalid problem JSON format.");
    }
  };

  const handleGenerate = async () => {
    const lines = testCasesText.trim().split('\n');
    const testCases = [];

    for (let line of lines) {
      const parts = line.split('=>');
      if (parts.length !== 2) {
        alert('❌ Invalid test case format. Use "input => output" format on each line.');
        return;
      }

      const input = parts[0].trim();
      const output = parts[1].trim();
      testCases.push({ input, output });
    }

    const dataToSend = { question, answer, testCases };
    setJsonOutput(dataToSend);
    setEdgeCases([]);

    try {
      const response = await fetch('http://localhost:5050/generate-testcases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dataToSend),
      });

      const result = await response.json();
      console.log("✅ Backend response:", result);
      setEdgeCases(result.edgeTestCases || []);
    } catch (error) {
      console.error('❌ Error calling backend:', error);
      alert('❌ Failed to fetch edge test cases.');
    }
  };

  const scrollBoxStyle = {
    maxHeight: '400px',
    overflowY: 'auto',
    backgroundColor: '#1e1e1e',
    color: '#dcdcdc',
    padding: '10px',
    borderRadius: '6px',
    whiteSpace: 'pre-wrap',
    fontFamily: 'Courier New, monospace',
    fontSize: '14px',
    border: '1px solid #555'
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif', maxWidth: '900px', margin: '0 auto' }}>
      <h1>🧠 Smart Interview Assistant</h1>

      {/* JSON Input */}
      <div style={{ marginBottom: '15px' }}>
        <label>📦 Paste Static Problem JSON:</label>
        <textarea
          placeholder="Paste the full problem JSON here..."
          rows={10}
          style={{ width: '100%', padding: '8px', marginTop: '4px' }}
          onBlur={(e) => handleJsonImport(e.target.value)}
        />
        <p style={{ fontSize: '12px', color: 'gray' }}>⬆️ It auto-fills question, code, and sample test cases</p>
      </div>

      {/* Question Input */}
      <div style={{ marginBottom: '15px' }}>
        <label>🧠 Question:</label>
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Enter your coding question"
          style={{ width: '100%', padding: '8px', marginTop: '4px' }}
        />
      </div>

      {/* Answer Input */}
      <div style={{ marginBottom: '15px' }}>
        <label>💡 Answer:</label>
        <textarea
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="Enter code logic or answer"
          rows={4}
          style={{ width: '100%', padding: '8px', marginTop: '4px' }}
        />
      </div>

      {/* Sample Test Cases */}
      <div style={{ marginBottom: '15px' }}>
        <label>🧪 Sample Test Cases (text format):</label>
        <textarea
          value={testCasesText}
          onChange={(e) => setTestCasesText(e.target.value)}
          placeholder={`Example:\n2 3 => 5\n10 20 => 30`}
          rows={6}
          style={{ width: '100%', padding: '8px', marginTop: '4px' }}
        />
      </div>

      {/* Generate Button */}
      <button
        onClick={handleGenerate}
        style={{ padding: '10px 20px', fontSize: '16px', cursor: 'pointer' }}
      >
        🚀 Generate Edge Test Cases
      </button>

      {/* Sent JSON Preview */}
      {jsonOutput && (
        <div style={{ marginTop: '30px' }}>
          <h3>📦 Sent JSON:</h3>
          <div style={scrollBoxStyle}>
            <pre>{JSON.stringify(jsonOutput, null, 2)}</pre>
          </div>
        </div>
      )}

      {/* Edge Test Cases Formatted */}
      {edgeCases.length > 0 && (
        <>
          <div style={{ marginTop: '30px' }}>
            <h3>🧪 Generated Test Cases:</h3>
            <div style={scrollBoxStyle}>
              {edgeCases.map((tc, idx) => (
                <div
                  key={idx}
                  style={{
                    borderBottom: '1px solid #444',
                    marginBottom: '12px',
                    paddingBottom: '8px'
                  }}
                >
                  <strong>{tc.name || `Test Case ${idx + 1}`}</strong><br />
                  <code>Input:</code> {tc.input ?? 'N/A'}<br />
                  <code>Output:</code> {tc.output ?? 'N/A'}<br />
                  <code>Score:</code> {tc.score ?? 'N/A'} |{' '}
                  <code>Time:</code> {tc.avg_time_sec ?? 'N/A'}s |{' '}
                  <code>Memory:</code> {tc.avg_memory_kb ?? 'N/A'} KB
                </div>
              ))}
            </div>
          </div>

          {/* Raw JSON View */}
          <div style={{ marginTop: '30px' }}>
            <h3>📄 Raw JSON View of Edge Test Cases:</h3>
            <div style={scrollBoxStyle}>
              <pre>{JSON.stringify(edgeCases, null, 2)}</pre>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default App;
