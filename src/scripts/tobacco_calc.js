export function calcTobacco(cigarettes, cigars, pipes) {
    let units = +cigarettes + (+cigars * 3) + (+pipes * 2);
    let result = 0;
    if (units <= 0) {
        result += 0;
    }
    if (units > 0 && units <= 10) {
        result += 25;
    }
    if (units > 10 && units <= 15) {
        result += 50;
    }
    if (units > 15 && units <= 20) {
        result += 75;
    }
    if (units > 20) {
        result += 999;
    }
    return result;
}


