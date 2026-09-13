import subprocess
import sys
import os
import signal
import threading

def stream_output(process, prefix, color_code):
    """Stream subprocess output with a colored prefix."""
    reset_code = "\033[0m"
    try:
        for line in iter(process.stdout.readline, ''):
            if not line:
                break
            print(f"{color_code}[{prefix}]{reset_code} {line}", end="", flush=True)
    except Exception:
        pass

def main():
    root_dir = os.path.dirname(os.path.abspath(__file__))
    backend_dir = os.path.join(root_dir, "backend")
    frontend_dir = os.path.join(root_dir, "frontend")

    print("\033[1;36m========================================\033[0m")
    print("\033[1;36m Starting Streamage Backend & Frontend \033[0m")
    print("\033[1;36m========================================\033[0m\n")

    # Start backend
    backend_proc = subprocess.Popen(
        [sys.executable, "run.py"],
        cwd=backend_dir,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1
    )

    # Start frontend
    # Use shell=True on Windows for npm
    npm_cmd = "npm.cmd" if os.name == "nt" else "npm"
    frontend_proc = subprocess.Popen(
        [npm_cmd, "run", "dev"],
        cwd=frontend_dir,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1
    )

    # Cyan for backend, Green for frontend
    backend_thread = threading.Thread(
        target=stream_output, 
        args=(backend_proc, "BACKEND", "\033[36m"), 
        daemon=True
    )
    frontend_thread = threading.Thread(
        target=stream_output, 
        args=(frontend_proc, "FRONTEND", "\033[32m"), 
        daemon=True
    )

    backend_thread.start()
    frontend_thread.start()

    def signal_handler(sig, frame):
        print("\n\033[1;33mShutting down backend and frontend...\033[0m")
        try:
            backend_proc.terminate()
            frontend_proc.terminate()
        except Exception:
            pass
        sys.exit(0)

    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)

    try:
        backend_proc.wait()
        frontend_proc.wait()
    except KeyboardInterrupt:
        signal_handler(None, None)

if __name__ == "__main__":
    main()
