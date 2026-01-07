'use client';

// Verilog Register Transfer Simulator
// Parses and executes simple register transfer operations

class VerilogSimulator {
    constructor() {
        this.reset();
    }

    reset() {
        // 8 general purpose registers R0-R7
        this.registers = {
            R0: 0, R1: 0, R2: 0, R3: 0,
            R4: 0, R5: 0, R6: 0, R7: 0
        };
        // Special registers
        this.Y = 0;       // ALU input register
        this.Z = 0;       // ALU output register
        this.bus = 0;     // Internal processor bus value

        // Control signals
        this.controlSignals = {
            R0in: 0, R0out: 0,
            R1in: 0, R1out: 0,
            R2in: 0, R2out: 0,
            R3in: 0, R3out: 0,
            R4in: 0, R4out: 0,
            R5in: 0, R5out: 0,
            R6in: 0, R6out: 0,
            R7in: 0, R7out: 0,
            Yin: 0, Yout: 0,
            Zin: 0, Zout: 0,
            MUXSelect: 0,
            ALUOp: 'NONE'
        };

        this.events = [];
        this.instructions = [];
        this.currentInstructionIndex = 0;
        this.isRunning = false;
    }

    addEvent(type, message, details = {}) {
        const event = {
            id: Date.now() + Math.random(),
            timestamp: new Date().toISOString(),
            type,
            message,
            details,
            step: this.currentInstructionIndex
        };
        this.events.push(event);
        return event;
    }

    parseCode(code) {
        this.instructions = [];
        const lines = code.split('\n');

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();

            // Skip empty lines and comments
            if (!line || line.startsWith('//')) continue;

            // Remove inline comments
            const cleanLine = line.split('//')[0].trim();
            if (!cleanLine) continue;

            const instruction = this.parseLine(cleanLine, i + 1);
            if (instruction) {
                this.instructions.push(instruction);
            }
        }

        this.addEvent('parse', `Parsed ${this.instructions.length} instructions`, { count: this.instructions.length });
        return this.instructions;
    }

    parseLine(line, lineNumber) {
        // Pattern: DEST <- SOURCE [OP SOURCE2]
        const transferPattern = /^(R[0-7]|Y|Z)\s*<-\s*(.+)$/i;
        const match = line.match(transferPattern);

        if (!match) {
            this.addEvent('error', `Syntax error at line ${lineNumber}: ${line}`);
            return null;
        }

        const dest = match[1].toUpperCase();
        const source = match[2].trim();

        // Check for ALU operations
        const addPattern = /^(R[0-7]|Y)\s*\+\s*(R[0-7]|Y|\d+)$/i;
        const subPattern = /^(R[0-7]|Y)\s*-\s*(R[0-7]|Y|\d+)$/i;
        const andPattern = /^(R[0-7]|Y)\s*&\s*(R[0-7]|Y|\d+)$/i;
        const orPattern = /^(R[0-7]|Y)\s*\|\s*(R[0-7]|Y|\d+)$/i;

        let addMatch = source.match(addPattern);
        let subMatch = source.match(subPattern);
        let andMatch = source.match(andPattern);
        let orMatch = source.match(orPattern);

        if (addMatch) {
            return {
                type: 'ALU',
                dest,
                src1: addMatch[1].toUpperCase(),
                src2: addMatch[2].toUpperCase(),
                op: 'ADD',
                lineNumber,
                original: line
            };
        } else if (subMatch) {
            return {
                type: 'ALU',
                dest,
                src1: subMatch[1].toUpperCase(),
                src2: subMatch[2].toUpperCase(),
                op: 'SUB',
                lineNumber,
                original: line
            };
        } else if (andMatch) {
            return {
                type: 'ALU',
                dest,
                src1: andMatch[1].toUpperCase(),
                src2: andMatch[2].toUpperCase(),
                op: 'AND',
                lineNumber,
                original: line
            };
        } else if (orMatch) {
            return {
                type: 'ALU',
                dest,
                src1: orMatch[1].toUpperCase(),
                src2: orMatch[2].toUpperCase(),
                op: 'OR',
                lineNumber,
                original: line
            };
        }

        // Check for constant
        const constMatch = source.match(/^(\d+)$/);
        if (constMatch) {
            return {
                type: 'LOAD_CONST',
                dest,
                value: parseInt(constMatch[1], 10),
                lineNumber,
                original: line
            };
        }

        // Check for hex constant
        const hexMatch = source.match(/^0x([0-9a-fA-F]+)$/);
        if (hexMatch) {
            return {
                type: 'LOAD_CONST',
                dest,
                value: parseInt(hexMatch[1], 16),
                lineNumber,
                original: line
            };
        }

        // Simple register transfer
        const regMatch = source.match(/^(R[0-7]|Y|Z)$/i);
        if (regMatch) {
            return {
                type: 'TRANSFER',
                dest,
                src: regMatch[1].toUpperCase(),
                lineNumber,
                original: line
            };
        }

        this.addEvent('error', `Unknown operation at line ${lineNumber}: ${line}`);
        return null;
    }

    resetSignals() {
        Object.keys(this.controlSignals).forEach(key => {
            if (key === 'ALUOp') {
                this.controlSignals[key] = 'NONE';
            } else {
                this.controlSignals[key] = 0;
            }
        });
    }

    getRegisterValue(name) {
        if (name === 'Y') return this.Y;
        if (name === 'Z') return this.Z;
        return this.registers[name] || 0;
    }

    setRegisterValue(name, value) {
        if (name === 'Y') {
            this.Y = value;
        } else if (name === 'Z') {
            this.Z = value;
        } else {
            this.registers[name] = value;
        }
    }

    async executeInstruction(instruction) {
        const events = [];
        this.resetSignals();

        switch (instruction.type) {
            case 'LOAD_CONST': {
                // Load constant via MUX to bus
                this.controlSignals.MUXSelect = 1;
                events.push(this.addEvent('control', `MUX Select = 1 (Constant path)`, { signal: 'MUXSelect', value: 1 }));

                this.bus = instruction.value;
                events.push(this.addEvent('bus', `Constant ${instruction.value} placed on bus`, { value: instruction.value }));

                // Enable destination input
                const destIn = `${instruction.dest}in`;
                this.controlSignals[destIn] = 1;
                events.push(this.addEvent('control', `${destIn} = 1`, { signal: destIn, value: 1 }));

                this.setRegisterValue(instruction.dest, instruction.value);
                events.push(this.addEvent('load', `Loaded ${instruction.value} into ${instruction.dest}`, {
                    register: instruction.dest,
                    value: instruction.value
                }));
                break;
            }

            case 'TRANSFER': {
                // Enable source output
                const srcOut = `${instruction.src}out`;
                this.controlSignals[srcOut] = 1;
                events.push(this.addEvent('control', `${srcOut} = 1`, { signal: srcOut, value: 1 }));

                const value = this.getRegisterValue(instruction.src);
                this.bus = value;
                events.push(this.addEvent('bus', `${instruction.src} (value: ${value}) placed on bus`, { value }));

                // Enable destination input
                const destIn = `${instruction.dest}in`;
                this.controlSignals[destIn] = 1;
                events.push(this.addEvent('control', `${destIn} = 1`, { signal: destIn, value: 1 }));

                this.setRegisterValue(instruction.dest, value);
                events.push(this.addEvent('transfer', `Transferred ${value} from ${instruction.src} to ${instruction.dest}`, {
                    from: instruction.src,
                    to: instruction.dest,
                    value
                }));
                break;
            }

            case 'ALU': {
                // Step 1: Load first operand into Y
                const src1Out = `${instruction.src1}out`;
                this.controlSignals[src1Out] = 1;
                events.push(this.addEvent('control', `${src1Out} = 1`, { signal: src1Out, value: 1 }));

                const val1 = this.getRegisterValue(instruction.src1);
                this.bus = val1;
                events.push(this.addEvent('bus', `${instruction.src1} (value: ${val1}) placed on bus`, { value: val1 }));

                this.controlSignals.Yin = 1;
                events.push(this.addEvent('control', `Yin = 1`, { signal: 'Yin', value: 1 }));
                this.Y = val1;
                events.push(this.addEvent('load', `Loaded ${val1} into Y register`, { register: 'Y', value: val1 }));

                // Step 2: Get second operand value
                let val2;
                if (/^\d+$/.test(instruction.src2)) {
                    val2 = parseInt(instruction.src2, 10);
                    this.controlSignals.MUXSelect = 1;
                    events.push(this.addEvent('control', `MUX Select = 1 (Constant: ${val2})`, { signal: 'MUXSelect', value: 1 }));
                } else {
                    val2 = this.getRegisterValue(instruction.src2);
                    const src2Out = `${instruction.src2}out`;
                    this.controlSignals[src2Out] = 1;
                    events.push(this.addEvent('control', `${src2Out} = 1`, { signal: src2Out, value: 1 }));
                }
                this.bus = val2;
                events.push(this.addEvent('bus', `Second operand (value: ${val2}) on bus`, { value: val2 }));

                // Step 3: Perform ALU operation
                this.controlSignals.ALUOp = instruction.op;
                events.push(this.addEvent('alu', `ALU Operation: ${instruction.op}`, { operation: instruction.op, a: this.Y, b: val2 }));

                let result;
                switch (instruction.op) {
                    case 'ADD': result = this.Y + val2; break;
                    case 'SUB': result = this.Y - val2; break;
                    case 'AND': result = this.Y & val2; break;
                    case 'OR': result = this.Y | val2; break;
                    default: result = 0;
                }

                this.Z = result;
                this.controlSignals.Zin = 1;
                events.push(this.addEvent('compute', `ALU Result: ${this.Y} ${instruction.op} ${val2} = ${result}`, {
                    result,
                    operation: instruction.op
                }));

                // Step 4: Transfer result to destination
                this.controlSignals.Zout = 1;
                events.push(this.addEvent('control', `Zout = 1`, { signal: 'Zout', value: 1 }));
                this.bus = result;
                events.push(this.addEvent('bus', `ALU result ${result} placed on bus`, { value: result }));

                const destIn = `${instruction.dest}in`;
                this.controlSignals[destIn] = 1;
                events.push(this.addEvent('control', `${destIn} = 1`, { signal: destIn, value: 1 }));

                this.setRegisterValue(instruction.dest, result);
                events.push(this.addEvent('load', `Loaded result ${result} into ${instruction.dest}`, {
                    register: instruction.dest,
                    value: result
                }));
                break;
            }
        }

        return events;
    }

    async step() {
        if (this.currentInstructionIndex >= this.instructions.length) {
            this.addEvent('complete', 'Simulation complete');
            return { done: true, events: this.events };
        }

        const instruction = this.instructions[this.currentInstructionIndex];
        this.addEvent('execute', `Executing: ${instruction.original}`, { instruction });

        await this.executeInstruction(instruction);
        this.currentInstructionIndex++;

        return {
            done: this.currentInstructionIndex >= this.instructions.length,
            events: this.events,
            registers: { ...this.registers, Y: this.Y, Z: this.Z },
            bus: this.bus,
            controlSignals: { ...this.controlSignals },
            currentInstruction: instruction
        };
    }

    getState() {
        return {
            registers: { ...this.registers, Y: this.Y, Z: this.Z },
            bus: this.bus,
            controlSignals: { ...this.controlSignals },
            events: this.events,
            currentInstructionIndex: this.currentInstructionIndex,
            instructions: this.instructions
        };
    }
}

export default VerilogSimulator;
