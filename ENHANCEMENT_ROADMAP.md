# Diabetes Calculator - Enhancement Roadmap

**Date:** May 12, 2026  
**Status:** Proposed Enhancements for Next Development Stage  
**Version:** 2.0 (Future)

## Executive Summary

This document outlines potential enhancements to improve the accuracy, sophistication, and maintainability of the DiabetesNr insurance calculator. These recommendations are based on a comparative analysis with the VidaNr calculator and modern actuarial best practices.

---

## 1. Actuarial Age Implementation

### Current State
- ✅ `calculate_age()` function now correctly calculates both regular and actuarial age
- ❌ Calculator uses **regular age** for all risk calculations
- ❌ No age differentiation in several risk factors (blood pressure, etc.)

### Proposed Enhancement
Switch from regular age to **actuarial age** ("age nearest birthday") for all insurance calculations.

**Rationale:**
- Actuarial age is the industry standard for life insurance underwriting
- Aligns with VidaNr calculator methodology
- More accurately reflects mortality and morbidity risk
- Already implemented in VidaNr with documented success

**Implementation:**
```javascript
// Current (index.js line 325)
_age = calculate_age(new Date(e.currentTarget.value)).regular;

// Proposed
_age = calculate_age(new Date(e.currentTarget.value)).actuarial;
```

**Impact:**
- Minimal code changes (already supported by infrastructure)
- May shift some borderline cases by ±1 year
- Requires actuarial team validation

**Effort:** Low (1-2 hours)  
**Risk:** Low  
**Business Value:** High (industry standard compliance)

---

## 2. Age-Based Blood Pressure Assessment

### Current State
**Simple threshold model:**
```javascript
if ((systolic > 145) || (diastolic > 95)) return 999;  // Reject
if ((systolic > 139) || (diastolic > 89)) return 75;   // +75%
if ((systolic > 131) || (diastolic > 80)) return 50;   // +50%
```

**Limitations:**
- No age differentiation (25-year-old and 65-year-old judged identically)
- OR logic may be overly strict (penalizes isolated elevations)
- Only 3 risk tiers
- Same rules for all coverage types (Life, Disability, Accidents, ILT)

### Proposed Enhancement
Implement **age-stratified blood pressure matrix** similar to VidaNr.

**VidaNr Approach:**
- 5 age groups: ≤39, 40-49, 50-59, 60-64, 65-69
- 8 diastolic ranges: ≤49, 50-89, 90-94, 95-99, 100-104, 105-109, 110-114, 115-124
- 9 systolic ranges: <90, 90-140, 140-145, 146-149, 150-155, 156-160, 161-165, 166-170, ≥171
- **Result:** 360+ unique risk combinations (more nuanced assessment)

**Example Comparison:**

| Scenario | Current (Diabetes) | Proposed (Matrix) | Why Better? |
|----------|-------------------|-------------------|-------------|
| Age 45, S:132, D:70 | +50% | 0% | Recognizes age-appropriate BP |
| Age 30, S:132, D:85 | +50% | +10% | More nuanced for young adults |
| Age 65, S:145, D:90 | +75% | +15% | Age-adjusted expectations |

**Data Requirements:**
- Actuarial team must provide age-stratified blood pressure risk tables
- CSV format: `age_group, diastolic_range, systolic_range, surcharge`
- Separate tables per coverage type if needed

**Implementation Steps:**
1. Create `diabetes_tension_matrix.csv` with actuarial data
2. Implement age grouping logic (similar to VidaNr)
3. Create diastolic/systolic range mapping
4. Update `calcHypertension()` to use matrix lookup
5. Add validation and edge case handling

**Effort:** Medium (2-3 days)  
**Risk:** Medium (requires new actuarial data)  
**Business Value:** High (more accurate risk assessment)

---

## 3. Blood Pressure Logic Clarification

### Current Ambiguity
The CSV table format is ambiguous:
```csv
Diabetes,systolic,diastolic,"surcharge"
tension,>145,>95,999
tension,>139,>89,75
tension,>131,>80,50
```

**Question:** Is this OR or AND logic?

**Current Implementation:** OR (either condition triggers surcharge)  
**Alternative:** AND (both conditions must be met)

### Impact Analysis

**Example:** Systolic 132, Diastolic 65

| Logic | Result | Reasoning |
|-------|--------|-----------|
| **OR** (current) | +50% | Systolic > 131 → penalty |
| **AND** | 0% | Diastolic not > 80 → no penalty |

**Recommendation:**
- Consult actuarial team to confirm OR vs AND
- Document decision in code comments and README
- Consider hybrid approach: AND for moderate ranges, OR for extreme values

**Effort:** Low (clarification only, minimal code if change needed)  
**Risk:** Low  
**Business Value:** Medium (accuracy and clarity)

---

## 4. Enhanced Risk Factor Granularity

### Current Simplifications

| Risk Factor | Current Tiers | Proposed Enhancement |
|------------|---------------|---------------------|
| **Tobacco** | 4 tiers (0, 1-10, 11-15, 16-20, >20 units) | Age-adjusted thresholds |
| **Alcohol** | 3 tiers (≤1, 2-3, >3 units) | Gender and age consideration |
| **IMC** | Simple ranges | Already age-stratified ✅ |
| **Hemoglobin** | 6 ranges | Consider diabetes type interaction |
| **Cholesterol** | 5 ranges | Age and diabetes type interaction |

### Tobacco Enhancement
**Current:** Same thresholds for all ages  
**Proposed:** Adjust risk by age group

Example:
```javascript
// Age < 40: Lower tolerance
// Age 40-60: Current thresholds
// Age > 60: Higher tolerance (typical for age group)
```

### Alcohol Enhancement
**Current:** Gender-neutral  
**Proposed:** Gender-specific thresholds (women metabolize alcohol differently)

**Effort:** Medium (requires actuarial data per factor)  
**Risk:** Low  
**Business Value:** Medium-High

---

## 5. Diabetes Type Interactions

### Current State
Most risk factors are applied uniformly regardless of diabetes type (Type 1 vs Type 2).

### Proposed Enhancement
Implement **diabetes type-specific risk modifiers** for:
- **Hemoglobin thresholds** (Type 1 may have different targets)
- **Insulin usage patterns** (expected for Type 1, concerning for Type 2)
- **Age interactions** (Type 1 younger onset implications)
- **Blood pressure targets** (may differ by type)

**Example:**
```javascript
function calcHemoglobin(hemoglobin, diabetesType) {
    if (diabetesType === 't1') {
        // Type 1 specific thresholds
    } else {
        // Type 2 specific thresholds
    }
}
```

**Effort:** Medium (3-4 days with actuarial input)  
**Risk:** Medium (requires medical validation)  
**Business Value:** High (clinical accuracy)

---

## 6. Code Quality Improvements

### A. Missing ILT Implementation Comment
**File:** `diabetes_age_calc.js`

**Current:**
```javascript
// TO BE DONE
function calcDiabetesByAgeILT(type, age) {
    return 0;
}
```

**Proposed:**
```javascript
// No age-based ILT surcharges per actuarial specifications
// ILT surcharges based on years since diagnosis only (see diabetes_years_calc.js)
function calcDiabetesByAgeILT(type, age) {
    return 0;
}
```

**Effort:** Trivial (5 minutes)  
**Risk:** None  
**Business Value:** Low (documentation clarity)

### B. Consistent Parameter Naming
**Status:** ✅ Fixed in branch `fix/tobacco-parameter-typo`

### C. Add Input Validation
**Proposed:**
- Range validation for all numeric inputs
- Type checking for all calculations
- Error handling for edge cases

**Example:**
```javascript
export function calcHypertension(systolic, diastolic) {
    // Validation
    if (systolic < 0 || systolic > 300) {
        throw new Error(`Invalid systolic value: ${systolic}`);
    }
    if (diastolic < 0 || diastolic > 200) {
        throw new Error(`Invalid diastolic value: ${diastolic}`);
    }
    
    // Calculation logic...
}
```

**Effort:** Medium (1-2 days)  
**Risk:** Low  
**Business Value:** Medium (robustness)

---

## 7. Testing Infrastructure

### Current State
- ❌ No automated tests
- ❌ Manual testing only
- ❌ No regression testing

### Proposed Enhancement
Implement comprehensive test suite using Jest (already in `package.json`).

**Test Coverage:**
1. **Unit Tests:**
   - Each calculation function (`calcHypertension`, `calcImc`, etc.)
   - Edge cases and boundary conditions
   - Input validation

2. **Integration Tests:**
   - Complete calculation workflows
   - Multi-factor interactions
   - Result compilation

3. **Regression Tests:**
   - Known calculation examples from actuarial tables
   - Historical cases
   - Comparison with VidaNr methodology where applicable

**Example Test:**
```javascript
describe('calcHypertension', () => {
    test('should return 0 for normal BP', () => {
        expect(calcHypertension(120, 80)).toBe(0);
    });
    
    test('should reject very high BP', () => {
        expect(calcHypertension(150, 100)).toBe(999);
    });
    
    test('should apply moderate surcharge', () => {
        expect(calcHypertension(140, 85)).toBe(75);
    });
});
```

**Effort:** High (1-2 weeks initial, ongoing maintenance)  
**Risk:** Low  
**Business Value:** Very High (quality assurance, confidence)

---

## 8. Documentation Enhancements

### A. Actuarial Rationale Documentation
Create detailed documentation explaining **why** each threshold and calculation exists.

**Example:** `docs/ACTUARIAL_RATIONALE.md`
- Medical basis for blood pressure thresholds
- Statistical data supporting diabetes age interactions
- Comparison with industry standards
- References to medical literature

### B. Calculation Examples
Add worked examples showing complete calculations for typical scenarios.

**Example:** `docs/CALCULATION_EXAMPLES.md`
- Best case scenario (minimal surcharges)
- Worst case scenario (rejection)
- Common middle cases
- Edge cases and special handling

### C. API Documentation
Document all calculation functions with JSDoc comments.

**Example:**
```javascript
/**
 * Calculates blood pressure surcharge for diabetic insurance applicants
 * @param {number} systolic - Systolic blood pressure (mmHg), range 65-145
 * @param {number} diastolic - Diastolic blood pressure (mmHg), range 45-95
 * @returns {number} Surcharge percentage (0, 50, 75, or 999 for rejection)
 * @throws {Error} If values are outside acceptable range
 */
export function calcHypertension(systolic, diastolic) {
    // ...
}
```

**Effort:** Medium (3-5 days)  
**Risk:** None  
**Business Value:** Medium (maintenance, knowledge transfer)

---

## 9. Performance Optimizations

### Current Performance
- ✅ Generally fast (simple calculations)
- ⚠️ Multiple redundant calculations in submission flow

### Proposed Optimizations

**A. Memoization**
Cache expensive calculations that don't change:
```javascript
// Cache IMC calculation
const imcCache = new Map();
function calcImcCached(weight, height) {
    const key = `${weight}-${height}`;
    if (!imcCache.has(key)) {
        imcCache.set(key, calcImc(weight, height));
    }
    return imcCache.get(key);
}
```

**B. Debounce Real-time Calculations**
Reduce calculation frequency during input:
```javascript
const debouncedCalc = debounce(() => {
    $result.tobacco = calcTobacco(...);
}, 300);
```

**Effort:** Low (1 day)  
**Risk:** Low  
**Business Value:** Low (already fast enough)

---

## 10. Future Technologies

### A. TypeScript Migration
**Benefits:**
- Type safety for all calculations
- Better IDE support
- Reduced runtime errors
- Self-documenting code

**Example:**
```typescript
type DiabetesType = 't1' | 't2';
type HemoglobinLevel = 'hem1' | 'hem2' | 'hem3' | 'hem4' | 'hem5' | 'hem6';

interface CalculationResult {
    life: number;
    disability: number;
    accident: number;
    ilt: number;
}

function calcDiabetesByAge(
    type: DiabetesType, 
    age: number
): CalculationResult {
    // Type-safe implementation
}
```

**Effort:** High (2-3 weeks)  
**Risk:** Medium (learning curve)  
**Business Value:** High (long-term maintainability)

### B. WebAssembly for Heavy Calculations
If matrix-based calculations become computationally intensive:
- Compile calculation core to WASM
- 10-100x performance improvement
- Cross-platform consistency

**Effort:** Very High  
**Risk:** High  
**Business Value:** Low (not needed currently)

---

## Priority Roadmap

### Phase 1: Quick Wins (1-2 weeks)
**Priority: HIGH**
1. ✅ Fix actuarial age calculation (DONE)
2. ✅ Fix tobacco parameter typo (DONE)
3. Clarify blood pressure OR vs AND logic (pending actuarial input)
4. Update ILT calculation comment
5. Switch to actuarial age if approved

### Phase 2: Enhanced Risk Assessment (1 month)
**Priority: HIGH**
1. Implement age-based blood pressure matrix (pending actuarial data)
2. Add diabetes type interactions for hemoglobin
3. Add comprehensive input validation
4. Basic unit test suite (critical calculations)

### Phase 3: Quality & Documentation (2-3 weeks)
**Priority: MEDIUM**
1. Complete test coverage
2. JSDoc documentation for all functions
3. Actuarial rationale document
4. Worked calculation examples

### Phase 4: Advanced Features (2-3 months)
**Priority: MEDIUM**
1. Enhanced granularity for all risk factors
2. Gender-specific alcohol thresholds
3. Complete integration test suite
4. Performance optimizations

### Phase 5: Long-term Evolution (6+ months)
**Priority: LOW**
1. TypeScript migration
2. Advanced analytics dashboard
3. Machine learning risk predictions
4. API integration capabilities

---

## Dependencies & Blockers

### Actuarial Dependencies
- **Blood pressure matrix data** (age-stratified)
- **Diabetes type-specific thresholds**
- **OR vs AND logic confirmation**
- **Age-adjusted tobacco/alcohol standards**

### Technical Dependencies
- None (all can be implemented with existing stack)

### Resource Requirements
- **Development:** 1 full-time developer
- **Actuarial:** Periodic consultations
- **QA:** Testing coordinator
- **Timeline:** 3-6 months for Phases 1-3

---

## Risk Assessment

| Enhancement | Technical Risk | Actuarial Risk | Timeline Risk | Mitigation |
|------------|----------------|----------------|---------------|------------|
| Actuarial Age | Low | Low | Low | Already implemented, tested in VidaNr |
| BP Matrix | Medium | High | Medium | Requires new data, extensive validation needed |
| Type Interactions | Medium | Medium | Medium | Phase implementation, medical review |
| Testing Suite | Low | None | Low | Standard practice, clear ROI |
| TypeScript | Medium | None | High | Optional, can defer indefinitely |

---

## Success Metrics

### Technical Metrics
- ✅ Test coverage > 80%
- ✅ Zero regression bugs
- ✅ Build time < 30 seconds
- ✅ All linting passing

### Business Metrics
- ✅ Calculation accuracy validated by actuarial team
- ✅ Processing time < 2 seconds per calculation
- ✅ User error rate reduced by 50%
- ✅ Support tickets reduced by 30%

### Compliance Metrics
- ✅ Alignment with industry standards
- ✅ Actuarial approval for all changes
- ✅ Audit trail for all calculations
- ✅ Documentation completeness

---

## Conclusion

The DiabetesNr calculator has a solid foundation but would benefit significantly from:

1. **Immediate:** Actuarial age implementation and blood pressure logic clarification
2. **Short-term:** Age-based blood pressure matrix for more accurate risk assessment
3. **Medium-term:** Comprehensive testing and enhanced risk factor granularity
4. **Long-term:** TypeScript migration and advanced features

The most impactful enhancement is the **age-based blood pressure matrix**, which would bring the diabetes calculator's sophistication closer to VidaNr while maintaining its specialized focus on diabetic populations.

**Next Steps:**
1. Schedule meeting with actuarial team
2. Obtain blood pressure matrix data
3. Validate OR vs AND logic
4. Prioritize Phase 1 enhancements
5. Begin Phase 2 planning

---

**Document Version:** 1.0  
**Last Updated:** May 12, 2026  
**Author:** Development Team  
**Reviewers:** Pending (Actuarial Team, Product Owner)
