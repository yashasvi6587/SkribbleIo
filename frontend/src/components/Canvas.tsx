import React, { useRef, useEffect } from 'react';
import { Socket } from 'socket.io-client';

interface CanvasProps {
  socket: Socket;
  isDrawer: boolean;
  color: string;
  size: number;
}

const Canvas: React.FC<CanvasProps> = ({ socket, isDrawer, color, size }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const isDrawing = useRef(false);

  // SETUP
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctxRef.current = ctx;
  }, []);

  // SOCKET LISTEN
  useEffect(() => {
    socket.on('draw_data', (data) => {
      if (!ctxRef.current) return;

      const ctx = ctxRef.current;

      if (data.type === 'start') {
        ctx.beginPath();
        ctx.moveTo(data.x, data.y);
        ctx.strokeStyle = data.color;
        ctx.lineWidth = data.size;
      }

      if (data.type === 'move') {
        ctx.lineTo(data.x, data.y);
        ctx.stroke();
      }

      if (data.type === 'end') {
        ctx.closePath();
      }
    });

    socket.on('canvas_clear', () => {
      if (!canvasRef.current || !ctxRef.current) return;
      ctxRef.current.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    });

    return () => {
      socket.off('draw_data');
      socket.off('canvas_clear');
    };
  }, [socket]);

  // HELPERS
  const getCoords = (e: React.MouseEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  const startDrawing = (e: React.MouseEvent) => {
    if (!isDrawer || !ctxRef.current) return;

    const { x, y } = getCoords(e);

    isDrawing.current = true;

    ctxRef.current.beginPath();
    ctxRef.current.moveTo(x, y);
    ctxRef.current.strokeStyle = color;
    ctxRef.current.lineWidth = size;

    socket.emit('draw_start', { x, y, color, size });
  };

  const draw = (e: React.MouseEvent) => {
    if (!isDrawing.current || !isDrawer || !ctxRef.current) return;

    const { x, y } = getCoords(e);

    ctxRef.current.lineTo(x, y);
    ctxRef.current.stroke();

    socket.emit('draw_move', { x, y });
  };

  const stopDrawing = () => {
    if (!isDrawing.current) return;

    isDrawing.current = false;
    ctxRef.current?.closePath();

    socket.emit('draw_end');
  };

  const clearCanvas = () => {
    if (!isDrawer || !ctxRef.current || !canvasRef.current) return;

    ctxRef.current.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    socket.emit('canvas_clear');
  };

  return (
    <div className="canvas-wrapper">
      <canvas
        ref={canvasRef}
        width={800}
        height={600}
        className="canvas"
        onMouseDown={startDrawing}
        onMouseMove={draw}
        onMouseUp={stopDrawing}
        onMouseLeave={stopDrawing}
      />

      {isDrawer && (
        <button className="clear-btn" onClick={clearCanvas}>
          🧹 Clear Canvas
        </button>
      )}
    </div>
  );
};

export default Canvas;