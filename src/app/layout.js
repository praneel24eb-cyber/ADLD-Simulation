import "./globals.css";

export const metadata = {
  title: "Verilog RTL Simulator | Register Transfer Visualization",
  description: "Interactive web-based simulator for visualizing Verilog register transfer operations. See data flow through registers, bus, MUX, and ALU in real-time.",
  keywords: "Verilog, simulator, register transfer, RTL, processor, ALU, MUX, visualization",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
