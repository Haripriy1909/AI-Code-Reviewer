import React, { useEffect, useRef, useState } from "react";
import Editor from "@monaco-editor/react";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

const App = () => {
  const [review, setReview] = useState(
    "### 👋 Welcome to AI Code Review\nWrite or paste your code on the left panel and click **Review Code** to get instant AI feedback, bug fixes, and optimizations."
  );
  const [language, setLanguage] = useState("python");
  const [loading, setLoading] = useState(false);
  const [code, setCode] = useState("# Write your code here...\n");
  const [isMobile, setIsMobile] = useState(false);

  // Prevent duplicate completion providers on re-renders
  const providersRegistered = useRef(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  function handleEditorDidMount(editor, monaco) {
    // Force quick suggestions & auto-trigger
    editor.updateOptions({
      quickSuggestions: { other: true, comments: false, strings: false },
      suggestOnTriggerCharacters: true,
      tabCompletion: "on",
      wordBasedSuggestions: "matchingDocuments",
      parameterHints: { enabled: true },
    });

    if (providersRegistered.current) return;
    providersRegistered.current = true;

    const snippetsByLang = {
      python: [
        { label: "def", insertText: "def ${1:func_name}(${2:args}):\n\t${0:pass}" },
        { label: "print", insertText: "print(${1:value})" },
        { label: "for", insertText: "for ${1:i} in range(${2:n}):\n\t${0}" },
        { label: "if", insertText: "if ${1:condition}:\n\t${0}" },
        { label: "class", insertText: "class ${1:ClassName}:\n\tdef __init__(self, ${2:args}):\n\t\t${0}" },
      ],
      javascript: [
        { label: "console.log", insertText: "console.log(${1:value});" },
        { label: "const", insertText: "const ${1:name} = ${2:value};" },
        { label: "function", insertText: "function ${1:name}(${2:params}) {\n\t${0}\n}" },
        { label: "arrow", insertText: "const ${1:name} = (${2:params}) => {\n\t${0}\n};" },
        { label: "for", insertText: "for (let ${1:i} = 0; ${1:i} < ${2:arr}.length; ${1:i}++) {\n\t${0}\n}" },
      ],
      cpp: [
        { label: "main", insertText: "#include <iostream>\nusing namespace std;\n\nint main() {\n\t${0}\n\treturn 0;\n}" },
        { label: "cout", insertText: "cout << ${1:value} << endl;" },
        { label: "for", insertText: "for (int ${1:i} = 0; ${1:i} < ${2:n}; ${1:i}++) {\n\t${0}\n}" },
      ],
      java: [
        { label: "main", insertText: "public static void main(String[] args) {\n\t${0}\n}" },
        { label: "sout", insertText: "System.out.println(${1:value});" },
        { label: "for", insertText: "for (int ${1:i} = 0; ${1:i} < ${2:n}; ${1:i}++) {\n\t${0}\n}" },
      ],
    };

    Object.entries(snippetsByLang).forEach(([lang, items]) => {
      monaco.languages.registerCompletionItemProvider(lang, {
        provideCompletionItems: (model, position) => {
          const word = model.getWordUntilPosition(position);
          const range = {
            startLineNumber: position.lineNumber,
            endLineNumber: position.lineNumber,
            startColumn: word.startColumn,
            endColumn: word.endColumn,
          };

          return {
            suggestions: items.map((s) => ({
              label: s.label,
              kind: monaco.languages.CompletionItemKind.Snippet,
              insertText: s.insertText,
              insertTextRules:
                monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
              range,
            })),
          };
        },
      });
    });
  }

  async function getReview() {
    if (!code.trim()) return;
    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/ai/get-res`, { code });
      setReview(response.data);
    } catch (err) {
      console.error(err);
      setReview(
        "### ❌ Error\nCould not fetch the AI review. Please check your server or API connection and try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#0d1117] text-gray-100 font-sans selection:bg-emerald-500/30">
      {/* Top Navbar */}
      <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#161b22]/90 backdrop-blur-md border-b border-gray-800 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <span className="text-white font-bold text-sm">AI</span>
          </div>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">
            Code<span className="text-emerald-400">Review</span>
          </h1>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <select
            className="bg-[#0d1117] text-gray-200 text-sm font-medium px-3 py-1.5 rounded-lg border border-gray-700 hover:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 transition cursor-pointer"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            <option value="python">Python</option>
            <option value="javascript">JavaScript</option>
            <option value="cpp">C++</option>
            <option value="java">Java</option>
          </select>

          <button
            onClick={() => setCode("")}
            className="hidden sm:inline-flex text-xs font-medium px-3 py-1.5 rounded-lg border border-gray-700 text-gray-400 hover:text-white hover:bg-gray-800 transition cursor-pointer"
          >
            Clear
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col lg:flex-row gap-4 p-3 sm:p-4 overflow-y-auto lg:overflow-hidden">
        {/* Left Panel: Code Editor */}
        <section className="flex-1 flex flex-col bg-[#161b22] rounded-2xl border border-gray-800 overflow-hidden shadow-xl min-h-[420px] lg:min-h-0">
          <div className="flex items-center justify-between px-4 py-2.5 bg-[#161b22] border-b border-gray-800">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500/80"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80"></span>
              <span className="ml-2 text-xs font-medium text-gray-400 uppercase tracking-wider">
                Editor • {language}
              </span>
            </div>
            <button
              onClick={() => setCode("")}
              className="sm:hidden text-xs text-gray-400 hover:text-white"
            >
              Clear
            </button>
          </div>

          <div className="flex-1 min-h-[300px]">
            {isMobile ? (
              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect="off"
                placeholder="Write or paste your code here..."
                className="w-full h-full min-h-[300px] p-4 bg-[#0d1117] text-emerald-100 font-mono text-sm leading-relaxed focus:outline-none resize-none"
              />
            ) : (
              <Editor
                height="100%"
                theme="vs-dark"
                language={language}
                value={code}
                onChange={(value) => setCode(value ?? "")}
                onMount={handleEditorDidMount}
                options={{
                  fontSize: 14,
                  minimap: { enabled: false },
                  wordWrap: "on",
                  scrollBeyondLastLine: false,
                  padding: { top: 14, bottom: 14 },
                  automaticLayout: true,
                  quickSuggestions: { other: true, comments: false, strings: false },
                  suggestOnTriggerCharacters: true,
                  parameterHints: { enabled: true },
                }}
              />
            )}
          </div>

          <div className="p-3 bg-[#161b22] border-t border-gray-800">
            <button
              onClick={getReview}
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl font-semibold text-base bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-lg shadow-emerald-900/30 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <svg
                    className="animate-spin h-5 w-5 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v8H4z"
                    ></path>
                  </svg>
                  Analyzing Code...
                </>
              ) : (
                <>
                  <span>✨</span> Review Code
                </>
              )}
            </button>
          </div>
        </section>

        {/* Right Panel: AI Review Output */}
        <section className="flex-1 flex flex-col bg-[#161b22] rounded-2xl border border-gray-800 overflow-hidden shadow-xl min-h-[380px] lg:min-h-0">
          <div className="flex items-center justify-between px-4 py-2.5 bg-[#161b22] border-b border-gray-800">
            <span className="text-xs font-medium text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
              <span>✨</span> AI Review Output
            </span>
          </div>

          <div className="flex-1 p-4 sm:p-6 overflow-y-auto bg-[#0d1117]/60">
            {loading ? (
              <div className="flex flex-col items-center justify-center h-full min-h-[200px] gap-3 text-gray-400">
                <div className="w-10 h-10 border-4 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin"></div>
                <p className="text-sm sm:text-base animate-pulse">
                  Gemini is analyzing your code...
                </p>
              </div>
            ) : (
              <div className="prose prose-invert max-w-none text-sm sm:text-base leading-relaxed [&_h1]:text-xl [&_h1]:font-bold [&_h1]:text-emerald-400 [&_h1]:mb-3 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-emerald-300 [&_h2]:mt-5 [&_h2]:mb-2 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-white [&_h3]:mt-4 [&_h3]:mb-2 [&_p]:text-gray-300 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-3 [&_ul]:text-gray-300 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-3 [&_pre]:bg-[#0d1117] [&_pre]:border [&_pre]:border-gray-800 [&_pre]:rounded-xl [&_pre]:p-3 [&_pre]:overflow-x-auto [&_pre]:my-3 [&_code]:text-sm [&_strong]:text-white">
                <ReactMarkdown rehypePlugins={[rehypeHighlight]}>
                  {review}
                </ReactMarkdown>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};

export default App;
