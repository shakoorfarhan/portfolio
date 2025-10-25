"use client";
import { useEffect, useRef } from "react";
import * as pdfjsLib from "pdfjs-dist";
import "pdfjs-dist/web/pdf_viewer.css";

// point to the worker (must be relative in Next.js)
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

export default function PDFViewer({ fileUrl }: { fileUrl: string }) {
    const containerRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!fileUrl || !containerRef.current) return;

        const loadingTask = pdfjsLib.getDocument(fileUrl);
        loadingTask.promise.then(async (pdf) => {
            const container = containerRef.current!;
            container.innerHTML = ""; // clear old content
            for (let i = 1; i <= pdf.numPages; i++) {
                const page = await pdf.getPage(i);
                const viewport = page.getViewport({ scale: 1.2 });

                const canvas = document.createElement("canvas");
                const context = canvas.getContext("2d")!;
                canvas.height = viewport.height;
                canvas.width = viewport.width;

                // No explicit type — TS will infer correctly
                const renderContext = {
                    canvasContext: context,
                    viewport,
                    canvas, // required at runtime but fine without type annotation
                };

                await page.render(renderContext).promise;
                container.appendChild(canvas);
            }
        });
    }, [fileUrl]);

    return (
        <div
            ref={containerRef}
            style={{
                width: "100%",
                height: "500px",
                overflowY: "auto",
                background: "#f8fafc",
                padding: "10px",
                borderRadius: "8px",
            }}
        />
    );
}