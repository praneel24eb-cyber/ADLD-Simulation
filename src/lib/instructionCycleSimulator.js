'use client';

// Instruction Cycle Simulator
// Simulates Fetch-Decode-Execute-Writeback cycle

class InstructionCycleSimulator {
    constructor() {
        this.reset();
    }

    reset() {
        // Memory (simple instruction memory)
        this.memory = {
            0x00: { opcode: 'LOAD', dest: 'R1', value: 10 },
            0x04: { opcode: 'LOAD', dest: 'R2', value: 5 },
            0x08: { opcode: 'ADD', dest: 'R3', src1: 'R1', src2: 'R2' },
            0x0C: { opcode: 'SUB', dest: 'R4', src1: 'R1', src2: 'R2' },
            0x10: { opcode: 'STORE', src: 'R3', addr: 0x20 },
            0x14: { opcode: 'HALT' }
        };

        // Registers
        this.registers = {
            R0: 0, R1: 0, R2: 0, R3: 0,
            R4: 0, R5: 0, R6: 0, R7: 0
        };

        // Special Registers
        this.PC = 0x00;           // Program Counter
        this.IR = null;           // Instruction Register
        this.MAR = 0x00;          // Memory Address Register
        this.MDR = null;          // Memory Data Register

        // Control signals
        this.controlSignals = {
            PCout: 0,
            MARin: 0,
            MDRout: 0,
            IRin: 0,
            ALUop: 'NONE',
            PCincrement: 0,
            Read: 0,
            Write: 0,
            Zin: 0,
            Zout: 0
        };

        // Current cycle phase
        this.phase = 'IDLE'; // FETCH, DECODE, EXECUTE, WRITEBACK
        this.subStep = 0;
        this.events = [];
        this.instructionCount = 0;
        this.isHalted = false;
        this.activeComponents = [];
        this.dataPath = null;
    }

    addEvent(type, message, details = {}) {
        const event = {
            id: Date.now() + Math.random(),
            timestamp: new Date().toISOString(),
            type,
            phase: this.phase,
            message,
            details,
            instructionNumber: this.instructionCount
        };
        this.events.push(event);
        return event;
    }

    resetSignals() {
        Object.keys(this.controlSignals).forEach(key => {
            if (key === 'ALUop') {
                this.controlSignals[key] = 'NONE';
            } else {
                this.controlSignals[key] = 0;
            }
        });
        this.activeComponents = [];
        this.dataPath = null;
    }

    async executeFetch() {
        const steps = [
            // T1: PC → MAR
            () => {
                this.resetSignals();
                this.controlSignals.PCout = 1;
                this.controlSignals.MARin = 1;
                this.MAR = this.PC;
                this.activeComponents = ['PC', 'MAR', 'BUS'];
                this.dataPath = { from: 'PC', to: 'MAR', value: this.PC };
                this.addEvent('fetch', `T1: PC (0x${this.PC.toString(16).padStart(2, '0')}) → MAR`, {
                    PC: this.PC,
                    MAR: this.MAR,
                    signal: 'PCout=1, MARin=1'
                });
            },
            // T2: Memory[MAR] → MDR, PC + 4 → PC
            () => {
                this.resetSignals();
                this.controlSignals.Read = 1;
                this.controlSignals.PCincrement = 1;
                this.MDR = this.memory[this.MAR];
                this.PC = this.PC + 4;
                this.activeComponents = ['MAR', 'MEMORY', 'MDR', 'PC'];
                this.dataPath = { from: 'MEMORY', to: 'MDR', value: this.MDR };
                this.addEvent('fetch', `T2: Memory[0x${this.MAR.toString(16).padStart(2, '0')}] → MDR, PC+4`, {
                    MDR: this.MDR,
                    PC: this.PC,
                    signal: 'Read=1, PCincrement=1'
                });
            },
            // T3: MDR → IR
            () => {
                this.resetSignals();
                this.controlSignals.MDRout = 1;
                this.controlSignals.IRin = 1;
                this.IR = this.MDR;
                this.activeComponents = ['MDR', 'IR', 'BUS'];
                this.dataPath = { from: 'MDR', to: 'IR', value: this.IR };
                this.addEvent('fetch', `T3: MDR → IR (${this.IR?.opcode || 'NULL'})`, {
                    IR: this.IR,
                    signal: 'MDRout=1, IRin=1'
                });
            }
        ];

        if (this.subStep < steps.length) {
            steps[this.subStep]();
            this.subStep++;
            return this.subStep >= steps.length;
        }
        return true;
    }

    async executeDecode() {
        this.resetSignals();

        if (!this.IR) {
            this.addEvent('error', 'No instruction to decode');
            return true;
        }

        this.activeComponents = ['IR', 'CONTROL_UNIT'];

        const instruction = this.IR;
        let decoded = `Opcode: ${instruction.opcode}`;

        switch (instruction.opcode) {
            case 'LOAD':
                decoded += `, Dest: ${instruction.dest}, Value: ${instruction.value}`;
                break;
            case 'ADD':
            case 'SUB':
                decoded += `, Dest: ${instruction.dest}, Src1: ${instruction.src1}, Src2: ${instruction.src2}`;
                break;
            case 'STORE':
                decoded += `, Src: ${instruction.src}, Addr: 0x${instruction.addr.toString(16)}`;
                break;
            case 'HALT':
                decoded += ' - Stop execution';
                break;
        }

        this.addEvent('decode', `Decoded: ${decoded}`, {
            instruction: this.IR,
            decoded
        });

        return true;
    }

    async executeExecute() {
        if (!this.IR) return true;

        const instruction = this.IR;
        this.resetSignals();

        switch (instruction.opcode) {
            case 'LOAD':
                this.activeComponents = ['CONTROL_UNIT', 'BUS', instruction.dest];
                this.dataPath = { from: 'IMMEDIATE', to: instruction.dest, value: instruction.value };
                this.registers[instruction.dest] = instruction.value;
                this.addEvent('execute', `LOAD: ${instruction.value} → ${instruction.dest}`, {
                    register: instruction.dest,
                    value: instruction.value
                });
                break;

            case 'ADD':
                this.controlSignals.ALUop = 'ADD';
                this.activeComponents = ['ALU', instruction.src1, instruction.src2, 'Z'];
                const addResult = this.registers[instruction.src1] + this.registers[instruction.src2];
                this.dataPath = { from: 'ALU', to: 'Z', value: addResult };
                this.addEvent('execute', `ALU: ${instruction.src1}(${this.registers[instruction.src1]}) + ${instruction.src2}(${this.registers[instruction.src2]}) = ${addResult}`, {
                    operation: 'ADD',
                    result: addResult
                });
                this.registers.Z = addResult;
                break;

            case 'SUB':
                this.controlSignals.ALUop = 'SUB';
                this.activeComponents = ['ALU', instruction.src1, instruction.src2, 'Z'];
                const subResult = this.registers[instruction.src1] - this.registers[instruction.src2];
                this.dataPath = { from: 'ALU', to: 'Z', value: subResult };
                this.addEvent('execute', `ALU: ${instruction.src1}(${this.registers[instruction.src1]}) - ${instruction.src2}(${this.registers[instruction.src2]}) = ${subResult}`, {
                    operation: 'SUB',
                    result: subResult
                });
                this.registers.Z = subResult;
                break;

            case 'STORE':
                this.activeComponents = ['MAR', 'MDR', 'MEMORY', instruction.src];
                this.MAR = instruction.addr;
                this.MDR = this.registers[instruction.src];
                this.memory[instruction.addr] = this.MDR;
                this.dataPath = { from: instruction.src, to: 'MEMORY', value: this.MDR };
                this.addEvent('execute', `STORE: ${instruction.src}(${this.registers[instruction.src]}) → Memory[0x${instruction.addr.toString(16)}]`, {
                    address: instruction.addr,
                    value: this.MDR
                });
                break;

            case 'HALT':
                this.isHalted = true;
                this.activeComponents = ['CONTROL_UNIT'];
                this.addEvent('execute', 'HALT: Stopping execution', {});
                break;
        }

        return true;
    }

    async executeWriteback() {
        if (!this.IR) return true;

        const instruction = this.IR;
        this.resetSignals();

        switch (instruction.opcode) {
            case 'ADD':
            case 'SUB':
                this.controlSignals.Zout = 1;
                this.activeComponents = ['Z', 'BUS', instruction.dest];
                this.registers[instruction.dest] = this.registers.Z;
                this.dataPath = { from: 'Z', to: instruction.dest, value: this.registers.Z };
                this.addEvent('writeback', `Z(${this.registers.Z}) → ${instruction.dest}`, {
                    register: instruction.dest,
                    value: this.registers.Z
                });
                break;

            case 'LOAD':
            case 'STORE':
            case 'HALT':
                this.addEvent('writeback', 'No writeback needed for this instruction', {});
                break;
        }

        return true;
    }

    async step() {
        if (this.isHalted) {
            return { done: true, halted: true };
        }

        let phaseDone = false;

        switch (this.phase) {
            case 'IDLE':
                this.phase = 'FETCH';
                this.subStep = 0;
                this.instructionCount++;
                this.addEvent('cycle', `=== Instruction ${this.instructionCount} ===`, {});
                break;

            case 'FETCH':
                phaseDone = await this.executeFetch();
                if (phaseDone) {
                    this.phase = 'DECODE';
                    this.subStep = 0;
                }
                break;

            case 'DECODE':
                phaseDone = await this.executeDecode();
                if (phaseDone) {
                    this.phase = 'EXECUTE';
                    this.subStep = 0;
                }
                break;

            case 'EXECUTE':
                phaseDone = await this.executeExecute();
                if (phaseDone) {
                    this.phase = 'WRITEBACK';
                    this.subStep = 0;
                }
                break;

            case 'WRITEBACK':
                phaseDone = await this.executeWriteback();
                if (phaseDone) {
                    this.phase = 'IDLE';
                    this.subStep = 0;
                }
                break;
        }

        return {
            done: this.isHalted,
            phase: this.phase,
            events: this.events,
            registers: { ...this.registers },
            PC: this.PC,
            IR: this.IR,
            MAR: this.MAR,
            MDR: this.MDR,
            controlSignals: { ...this.controlSignals },
            activeComponents: [...this.activeComponents],
            dataPath: this.dataPath
        };
    }

    getState() {
        return {
            phase: this.phase,
            events: this.events,
            registers: { ...this.registers },
            PC: this.PC,
            IR: this.IR,
            MAR: this.MAR,
            MDR: this.MDR,
            controlSignals: { ...this.controlSignals },
            activeComponents: [...this.activeComponents],
            dataPath: this.dataPath,
            isHalted: this.isHalted,
            instructionCount: this.instructionCount,
            memory: { ...this.memory }
        };
    }
}

export default InstructionCycleSimulator;
