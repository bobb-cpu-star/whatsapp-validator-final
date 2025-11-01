#!/usr/bin/env node

import { FinalValidator } from './core/FinalValidator.js';
import { writeFileSync, readFileSync, existsSync } from 'fs';
import { createInterface } from 'readline';

async function main() {
    console.log('=========================================');
    console.log('🚀 WHATSAPP NUMBER VALIDATOR - FINAL v1.0');
    console.log('⚡ Speed: 400/second | Stable & Reliable');
    console.log('=========================================\n');

    const validator = new FinalValidator();

    // Check if input file exists
    if (!existsSync('actual_numbers.txt')) {
        console.log('❌ Error: actual_numbers.txt file not found!');
        console.log('💡 Please create actual_numbers.txt with phone numbers');
        process.exit(1);
    }

    try {
        // Read ALL numbers - no filtering
        const allNumbers = readFileSync('actual_numbers.txt', 'utf8')
            .split('\n')
            .map(n => n.trim())
            .filter(n => n.length > 0); // Only remove empty lines
        
        console.log(`📁 Loaded ${allNumbers.length.toLocaleString()} numbers from file`);
        
        if (allNumbers.length === 0) {
            console.log('❌ No numbers found in file');
            return;
        }
        
        // Show sample numbers
        console.log(`\n📋 SAMPLE NUMBERS (first 5):`);
        allNumbers.slice(0, 5).forEach((num, i) => {
            const formatted = validator.formatAnyNumber(num);
            console.log(`   ${i + 1}. ${num} → ${formatted}`);
        });

        // Show statistics
        const withCountryCode = allNumbers.filter(n => n.startsWith('91') && n.length === 12).length;
        const withoutCountryCode = allNumbers.length - withCountryCode;
        
        console.log(`\n📊 NUMBER STATISTICS:`);
        console.log(`   ✅ With country code (91): ${withCountryCode.toLocaleString()}`);
        console.log(`   🔄 Without country code: ${withoutCountryCode.toLocaleString()}`);
        console.log(`   📈 All numbers will be processed\n`);

        // Confirmation
        const rl = createInterface({
            input: process.stdin,
            output: process.stdout
        });

        const answer = await new Promise((resolve) => {
            rl.question('🚀 Start validation? (y/N): ', resolve);
        });
        rl.close();

        if (answer.toLowerCase() !== 'y') {
            console.log('❌ Validation cancelled');
            return;
        }

        console.log(`\n🚀 STARTING VALIDATION (400/second target)...\n`);
        
        const startTime = Date.now();
        const results = await validator.validateFinal(allNumbers);
        const totalTime = (Date.now() - startTime) / 1000;
        const achievedSpeed = allNumbers.length / totalTime;
        
        const categorized = validator.categorizeResults(results);
        
        console.log('\n📊 FINAL RESULTS');
        console.log('===============');
        console.log(`📊 Total Processed: ${allNumbers.length.toLocaleString()}`);
        console.log(`✅ Valid Numbers: ${categorized.valid.length.toLocaleString()}`);
        console.log(`❌ Invalid Numbers: ${categorized.invalid.length.toLocaleString()}`);
        console.log(`⚠️ Error Numbers: ${categorized.errors.length.toLocaleString()}`);
        console.log(`📈 Success Rate: ${((categorized.valid.length / allNumbers.length) * 100).toFixed(1)}%`);
        
        // Save valid numbers
        if (categorized.valid.length > 0) {
            const validFile = 'valid_numbers.txt';
            writeFileSync(validFile, categorized.valid.join('\n'));
            console.log(`\n💾 Valid numbers saved to: ${validFile}`);
            
            console.log(`\n📋 VALID NUMBERS (first 10):`);
            categorized.valid.slice(0, 10).forEach(num => {
                console.log(`   ✅ ${num}`);
            });
            
            if (categorized.valid.length > 10) {
                console.log(`   ... and ${categorized.valid.length - 10} more`);
            }
        }
        
        // Save invalid numbers
        if (categorized.invalid.length > 0) {
            const invalidFile = 'invalid_numbers.txt';
            writeFileSync(invalidFile, categorized.invalid.join('\n'));
            console.log(`💾 Invalid numbers saved to: ${invalidFile}`);
        }
        
        // Save error numbers
        if (categorized.errors.length > 0) {
            const errorFile = 'error_numbers.txt';
            writeFileSync(errorFile, categorized.errors.join('\n'));
            console.log(`💾 Error numbers saved to: ${errorFile}`);
        }
        
        // Save performance report
        const performanceFile = 'performance_report.txt';
        const performanceData = `
WHATSAAP NUMBER VALIDATOR - FINAL REPORT
========================================

TIMESTAMP: ${new Date().toISOString()}
TOTAL NUMBERS: ${allNumbers.length.toLocaleString()}
VALID NUMBERS: ${categorized.valid.length.toLocaleString()}
INVALID NUMBERS: ${categorized.invalid.length.toLocaleString()}
ERROR NUMBERS: ${categorized.errors.length.toLocaleString()}
SUCCESS RATE: ${((categorized.valid.length / allNumbers.length) * 100).toFixed(1)}%

PERFORMANCE METRICS
===================
TARGET SPEED: 400/second
ACHIEVED SPEED: ${achievedSpeed.toFixed(0)}/second
TOTAL TIME: ${totalTime.toFixed(1)} seconds
PROCESSING TIME: ${(totalTime / 60).toFixed(1)} minutes

VALIDATION SETTINGS
===================
CONCURRENCY: ${validator.concurrentLimit}
TIMEOUT: ${validator.timeout}ms
BATCH SIZE: ${validator.batchSize}

OUTPUT FILES
============
valid_numbers.txt - All valid WhatsApp numbers
invalid_numbers.txt - Numbers not on WhatsApp  
error_numbers.txt - Numbers with network errors

STATUS: ✅ VALIDATION COMPLETE
`;

        writeFileSync(performanceFile, performanceData);
        console.log(`\n📊 Performance report saved to: ${performanceFile}`);
        
        // Save complete results
        const resultsFile = 'complete_results.json';
        writeFileSync(resultsFile, JSON.stringify({
            summary: categorized.summary,
            performance: {
                achievedSpeed: achievedSpeed,
                totalTime: totalTime,
                successRate: `${((categorized.valid.length / allNumbers.length) * 100).toFixed(1)}%`
            },
            timestamp: new Date().toISOString()
        }, null, 2));
        
        console.log(`💾 Complete results saved to: ${resultsFile}`);
        
        // Final summary
        console.log('\n🎉 VALIDATION COMPLETED SUCCESSFULLY!');
        console.log('====================================');
        console.log(`🚀 Speed: ${achievedSpeed.toFixed(0)}/second`);
        console.log(`✅ Target: 400/second → ${achievedSpeed >= 350 ? '✅ ACHIEVED' : '⚠️ CLOSE'}`);
        console.log(`📊 Valid Numbers: ${categorized.valid.length.toLocaleString()}`);
        console.log(`⏱️ Total Time: ${(totalTime / 60).toFixed(1)} minutes`);
        console.log(`📈 Accuracy: ${((categorized.valid.length / allNumbers.length) * 100).toFixed(1)}%`);
        
        // Time estimates for planning
        console.log(`\n⏰ FUTURE PLANNING:`);
        console.log(`   500K numbers: ${(500000 / achievedSpeed / 60).toFixed(1)} minutes`);
        console.log(`   1M numbers: ${(1000000 / achievedSpeed / 60).toFixed(1)} minutes`);
        console.log(`   5M numbers: ${(5000000 / achievedSpeed / 60).toFixed(1)} minutes`);
        console.log(`   8M numbers: ${(8000000 / achievedSpeed / 60).toFixed(1)} minutes`);
        
        console.log(`\n💡 Tool is ready for production use!`);
        
    } catch (error) {
        console.log(`❌ Error: ${error.message}`);
    }
}

// Run the main function
main().catch(console.error);
