const fs = require('fs');

// Function to convert a number from any base to decimal (BigInt for large numbers)
function convertToDecimal(valueStr, base) {
    const baseInt = BigInt(parseInt(base, 10));
    let result = 0n;
    const digits = valueStr.toLowerCase();
    
    for (let i = 0; i < digits.length; i++) {
        const char = digits[i];
        let digitValue;
        
        if (char >= '0' && char <= '9') {
            digitValue = BigInt(parseInt(char, 10));
        } else if (char >= 'a' && char <= 'z') {
            digitValue = BigInt(10 + char.charCodeAt(0) - 'a'.charCodeAt(0));
        } else {
            throw new Error(`Invalid character '${char}' in base ${base} number`);
        }
        
        if (digitValue >= baseInt) {
            throw new Error(`Digit '${char}' is invalid for base ${base}`);
        }
        
        result = result * baseInt + digitValue;
    }
    
    return result;
}

// Simple BSON decoder for basic cases
function simpleBSONDecoder(bsonData) {
    // For simple cases where BSON data is just base64 encoded JSON
    try {
        if (typeof bsonData === 'string' && bsonData.includes('{') && bsonData.includes('}')) {
            // If it looks like JSON, try to parse it directly
            return JSON.parse(bsonData);
        } else if (typeof bsonData === 'string') {
            // If it's base64 encoded, decode it
            const buffer = Buffer.from(bsonData, 'base64');
            const decodedString = buffer.toString('utf8');
            
            // Try to parse as JSON
            try {
                return JSON.parse(decodedString);
            } catch (e) {
                // If not JSON, return as string
                return { value: decodedString, base: "10" };
            }
        }
    } catch (error) {
        console.warn('BSON decoding failed:', error.message);
        return { value: bsonData, base: "10" }; // Fallback
    }
    
    return { value: bsonData, base: "10" }; // Default fallback
}

// Function to extract all roots from the JSON data
function extractRoots(data) {
    const roots = [];
    const n = data.keys.n;
    
    for (let i = 1; i <= n; i++) {
        const key = i.toString();
        if (data[key]) {
            let { base, value } = data[key];
            
            // Check if this might be BSON encoded data
            if (base === 'bson' || base === 'BSON' || 
                (typeof value === 'string' && value.length > 100 && 
                 !value.match(/^[0-9a-fA-F]+$/) && !value.match(/^[0-9]+$/))) {
                
                console.log(`Decoding BSON for root ${i}...`);
                const decoded = simpleBSONDecoder(value);
                
                if (decoded.base && decoded.value) {
                    base = decoded.base;
                    value = decoded.value;
                } else if (typeof decoded === 'object') {
                    // Handle different BSON structures
                    const firstKey = Object.keys(decoded)[0];
                    if (decoded[firstKey] && decoded[firstKey].base && decoded[firstKey].value) {
                        base = decoded[firstKey].base;
                        value = decoded[firstKey].value;
                    }
                }
            }
            
            try {
                const decimalValue = convertToDecimal(value, base);
                roots.push(decimalValue);
                console.log(`Root ${i} (base ${base}): ${value} → ${decimalValue}`);
            } catch (error) {
                console.error(`Error converting root ${i}:`, error.message);
            }
        }
    }
    
    return roots;
}

// Function to calculate the constant term from roots
function calculateConstantTerm(roots) {
    if (roots.length === 0) return 0n;
    
    let product = 1n;
    for (const root of roots) {
        product *= root;
    }
    
    // Constant term = (-1)^n * (r1 * r2 * ... * rn)
    const sign = roots.length % 2 === 0 ? 1n : -1n;
    return sign * product;
}

// Main function to process the polynomial file
function processPolynomialFile(filename) {
    try {
        // Read and parse the JSON file
        const fileContent = fs.readFileSync(filename, 'utf8');
        const data = JSON.parse(fileContent);
        
        console.log(`Processing polynomial with n=${data.keys.n}, k=${data.keys.k}`);
        
        // Extract and convert all roots to decimal
        const roots = extractRoots(data);
        
        if (roots.length !== data.keys.n) {
            console.warn(`Warning: Expected ${data.keys.n} roots, found ${roots.length}`);
        }
        
        console.log(`\nFound ${roots.length} roots:`);
        roots.forEach((root, index) => {
            console.log(`Root ${index + 1}: ${root}`);
        });
        
        // Calculate the constant term
        const constantTerm = calculateConstantTerm(roots);
        
        console.log(`\nConstant term (c) of the polynomial: ${constantTerm}`);
        console.log(`Decimal value: ${constantTerm.toString()}`);
        
        return constantTerm;
        
    } catch (error) {
        console.error('Error processing file:', error.message);
        throw error;
    }
}

// STEP 6: Process the specific test case
function processSpecificTestCase() {
    console.log("=".repeat(60));
    console.log("PROCESSING SPECIFIC TEST CASE");
    console.log("=".repeat(60));
    
    const testData = {
        "keys": {
            "n": 10,
            "k": 7
        },
        "1": {
            "base": "6",
            "value": "13444211440455345511"
        },
        "2": {
            "base": "15",
            "value": "aed7015a346d635"
        },
        "3": {
            "base": "15",
            "value": "6aeeb69631c227c"
        },
        "4": {
            "base": "16",
            "value": "e1b5e05623d881f"
        },
        "5": {
            "base": "8",
            "value": "316034514573652620673"
        },
        "6": {
            "base": "3",
            "value": "2122212201122002221120200210011020220200"
        },
        "7": {
            "base": "3",
            "value": "20120221122211000100210021102001201112121"
        },
        "8": {
            "base": "6",
            "value": "20220554335330240002224253"
        },
        "9": {
            "base": "12",
            "value": "45153788322a1255483"
        },
        "10": {
            "base": "7",
            "value": "1101613130313526312514143"
        }
    };

    // Convert all roots to decimal
    const roots = [];
    for (let i = 1; i <= 10; i++) {
        const rootData = testData[i.toString()];
        try {
            const decimalValue = convertToDecimal(rootData.value, rootData.base);
            roots.push(decimalValue);
            console.log(`Root ${i} (base ${rootData.base}): ${rootData.value} → ${decimalValue}`);
        } catch (error) {
            console.error(`Error converting root ${i}:`, error.message);
        }
    }

    // Calculate constant term
    const constantTerm = calculateConstantTerm(roots);
    console.log(`\nFinal constant term (c): ${constantTerm}`);
    console.log(`Decimal value: ${constantTerm.toString()}`);
    
    return constantTerm;
}

// Main execution
if (require.main === module) {
    // Check if a filename was provided as argument
    if (process.argv.length > 2) {
        const filename = process.argv[2];
        processPolynomialFile(filename);
    } else {
        // If no filename provided, run the specific test case
        processSpecificTestCase();
    }
}

module.exports = {
    convertToDecimal,
    extractRoots,
    calculateConstantTerm,
    processPolynomialFile,
    processSpecificTestCase
};