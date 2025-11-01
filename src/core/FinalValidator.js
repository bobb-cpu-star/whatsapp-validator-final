import axios from 'axios';
import pLimit from 'p-limit';

export class FinalValidator {
    constructor() {
        this.concurrentLimit = 200; // 400/second ke liye perfect
        this.timeout = 15000; // 15 seconds - reliable
        this.successCount = 0;
        this.invalidCount = 0;
        this.errorCount = 0;
        this.totalProcessed = 0;
        this.batchSize = 1000;
    }

    async validateFinal(numbers) {
        console.log(`🚀 FINAL VALIDATION STARTED`);
        console.log(`📊 Numbers: ${numbers.length.toLocaleString()}`);
        console.log(`⚡ Target: 400/second | Stable & Reliable\n`);
        
        this.successCount = 0;
        this.invalidCount = 0;
        this.errorCount = 0;
        this.totalProcessed = 0;
        
        const startTime = Date.now();
        
        // Process ALL numbers - no skipping
        const results = [];
        const batchCount = Math.ceil(numbers.length / this.batchSize);
        
        console.log(`🔄 Processing ${batchCount} batches...\n`);
        
        for (let i = 0; i < batchCount; i++) {
            const batchStart = i * this.batchSize;
            const batchEnd = Math.min(batchStart + this.batchSize, numbers.length);
            const batch = numbers.slice(batchStart, batchEnd);
            
            // Show progress every batch
            const percent = ((batchStart / numbers.length) * 100).toFixed(1);
            console.log(`🔄 Batch ${i + 1}/${batchCount} (${percent}%) - ${batch.length} numbers`);
            
            const batchResults = await this.processFinalBatch(batch, startTime, numbers.length);
            results.push(...batchResults);
            
            // Small delay between batches for stability
            if (i < batchCount - 1) {
                await this.delay(100);
            }
        }
        
        const totalTime = (Date.now() - startTime) / 1000;
        const speed = numbers.length / totalTime;
        
        console.log(`\n🎉 FINAL VALIDATION COMPLETE`);
        console.log(`📊 Total Processed: ${numbers.length.toLocaleString()}`);
        console.log(`✅ Valid: ${this.successCount.toLocaleString()}`);
        console.log(`❌ Invalid: ${this.invalidCount.toLocaleString()}`);
        console.log(`⚠️ Errors: ${this.errorCount.toLocaleString()}`);
        console.log(`⚡ Speed: ${speed.toFixed(0)} validations/second`);
        console.log(`⏱️ Time: ${totalTime.toFixed(1)} seconds`);
        console.log(`📈 Success Rate: ${((this.successCount / numbers.length) * 100).toFixed(1)}%`);
        
        return results;
    }

    async processFinalBatch(batch, startTime, totalNumbers) {
        const limit = pLimit(this.concurrentLimit);
        
        const promises = batch.map((number, index) => 
            limit(async () => {
                // Small stagger to avoid rate limiting
                if (index % 10 === 0) {
                    await this.delay(5);
                }
                
                const result = await this.finalCheck(number);
                this.totalProcessed++;
                
                if (result.exists) this.successCount++;
                else if (result.error) this.errorCount++;
                else this.invalidCount++;
                
                // Progress every 10,000 numbers
                if (this.totalProcessed % 10000 === 0) {
                    const elapsed = (Date.now() - startTime) / 1000;
                    const speed = this.totalProcessed / elapsed;
                    const percent = ((this.totalProcessed / totalNumbers) * 100).toFixed(1);
                    console.log(`📈 ${this.totalProcessed.toLocaleString()}/${totalNumbers.toLocaleString()} (${percent}%) | Speed: ${speed.toFixed(0)}/sec | ✅:${this.successCount.toLocaleString()}`);
                }
                
                return result;
            })
        );

        return await Promise.all(promises);
    }

    async finalCheck(phoneNumber) {
        // ACCEPT ALL NUMBER FORMATS - No skipping
        const formatted = this.formatAnyNumber(phoneNumber);
        
        try {
            const response = await axios.get(`https://api.whatsapp.com/send?phone=${formatted}`, {
                timeout: this.timeout,
                headers: this.getFinalHeaders(),
                validateStatus: null,
                maxRedirects: 3
            });

            const exists = this.finalAnalysis(response);
            
            return {
                original: phoneNumber,
                formatted: formatted,
                exists: exists,
                status: response.status,
                timestamp: new Date().toISOString()
            };
            
        } catch (error) {
            return {
                original: phoneNumber,
                formatted: this.formatAnyNumber(phoneNumber),
                exists: false,
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    formatAnyNumber(phoneNumber) {
        // ACCEPT ALL FORMATS - No number skipped
        let cleaned = phoneNumber.replace(/\D/g, '');
        
        // Remove leading zeros
        cleaned = cleaned.replace(/^0+/, '');
        
        // Handle different formats
        if (cleaned.startsWith('91') && cleaned.length === 12) {
            return cleaned; // 91XXXXXXXXXX
        } else if (cleaned.length === 10) {
            return '91' + cleaned; // XXXXXXXXXX → 91XXXXXXXXXX
        } else if (cleaned.startsWith('1') && cleaned.length === 11) {
            return cleaned; // US numbers
        } else {
            return cleaned; // Return as-is for other formats
        }
    }

    finalAnalysis(response) {
        const html = response.data || '';
        const status = response.status;
        
        // RELIABLE analysis
        if (status === 200) {
            // 200 status + WhatsApp content = VALID
            if (html.includes('WhatsApp') || html.includes('message')) {
                return true;
            }
            return false;
        }
        
        if (status === 404) {
            return false; // 404 = invalid
        }
        
        // Content-based checks
        if (html.includes('Use WhatsApp on your phone') || html.includes('Chat with')) {
            return true;
        }
        
        if (html.includes('not on WhatsApp') || html.includes('invalid')) {
            return false;
        }
        
        return false; // Default to false for safety
    }

    categorizeResults(results) {
        const validNumbers = results.filter(r => r.exists).map(r => r.original);
        const invalidNumbers = results.filter(r => !r.exists && !r.error).map(r => r.original);
        const errorNumbers = results.filter(r => r.error).map(r => r.original);
        
        return {
            valid: validNumbers,
            invalid: invalidNumbers,
            errors: errorNumbers,
            summary: {
                total: results.length,
                valid: validNumbers.length,
                invalid: invalidNumbers.length,
                errors: errorNumbers.length
            }
        };
    }

    getFinalHeaders() {
        return {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9',
            'Accept-Encoding': 'gzip, deflate, br'
        };
    }

    async delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}
