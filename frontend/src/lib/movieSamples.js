// Example programs for the 3D Movie page (every one of them works with miniTracer.js)

export const MOVIE_LANGUAGES = [
  { id: "python", label: "Python" },
  { id: "c", label: "C" },
  { id: "cpp", label: "C++" },
  { id: "java", label: "Java" },
  { id: "javascript", label: "JavaScript" },
];

export const MOVIE_SAMPLES = {
  python: [
    {
      title: "Variables and print",
      code: `name = "Student"
age = 26

print("Hello,", name)
print("Your age is:", age)
`,
    },
    {
      title: "If / else",
      code: `age = 26

if age >= 18:
    print("You are an adult")
else:
    print("You are a child")
`,
    },
    {
      title: "Loop (sum)",
      code: `total = 0

for i in range(1, 6):
    total = total + i

print("Total is", total)
`,
    },
    {
      title: "While loop + if",
      code: `count = 0

while count < 4:
    count += 1
    if count % 2 == 0:
        print(count, "is even")
    else:
        print(count, "is odd")
`,
    },
  ],

  c: [
    {
      title: "Variables and printf",
      code: `#include <stdio.h>

int main() {
    int age = 26;
    double price = 9.5;

    printf("Your age is: %d\\n", age);
    printf("Price: %.2f\\n", price);
    return 0;
}
`,
    },
    {
      title: "If / else if / else",
      code: `#include <stdio.h>

int main() {
    int marks = 72;

    if (marks >= 90) {
        printf("Grade A\\n");
    } else if (marks >= 60) {
        printf("Grade B\\n");
    } else {
        printf("Grade C\\n");
    }
    return 0;
}
`,
    },
    {
      title: "For loop (sum)",
      code: `#include <stdio.h>

int main() {
    int sum = 0;

    for (int i = 1; i <= 5; i++) {
        sum = sum + i;
    }

    printf("Sum = %d\\n", sum);
    return 0;
}
`,
    },
  ],

  cpp: [
    {
      title: "Variables and cout",
      code: `#include <iostream>
using namespace std;

int main() {
    string name = "Student";
    int age = 26;

    cout << "Hello, " << name << endl;
    cout << "Your age is: " << age << endl;
    return 0;
}
`,
    },
    {
      title: "If / else",
      code: `#include <iostream>
using namespace std;

int main() {
    int age = 16;

    if (age >= 18) {
        cout << "Adult" << endl;
    } else {
        cout << "Child" << endl;
    }
    return 0;
}
`,
    },
    {
      title: "While loop (countdown)",
      code: `#include <iostream>
using namespace std;

int main() {
    int n = 3;

    while (n > 0) {
        cout << n << endl;
        n--;
    }
    cout << "Go!" << endl;
    return 0;
}
`,
    },
  ],

  java: [
    {
      title: "Variables and println",
      code: `public class Main {
    public static void main(String[] args) {
        String name = "Student";
        int age = 26;

        System.out.println("Hello, " + name);
        System.out.println("Your age is: " + age);
    }
}
`,
    },
    {
      title: "If / else",
      code: `public class Main {
    public static void main(String[] args) {
        int age = 26;

        if (age >= 18) {
            System.out.println("Adult");
        } else {
            System.out.println("Child");
        }
    }
}
`,
    },
    {
      title: "For loop (even / odd)",
      code: `public class Main {
    public static void main(String[] args) {
        for (int i = 1; i <= 4; i++) {
            if (i % 2 == 0) {
                System.out.println(i + " is even");
            } else {
                System.out.println(i + " is odd");
            }
        }
    }
}
`,
    },
  ],

  javascript: [
    {
      title: "Variables and console.log",
      code: `let name = "Student";
const age = 26;

console.log("Hello,", name);
console.log("Your age is:", age);
`,
    },
    {
      title: "If / else",
      code: `let age = 26;

if (age >= 18) {
  console.log("Adult");
} else {
  console.log("Child");
}
`,
    },
    {
      title: "While loop (sum)",
      code: `let i = 1;
let sum = 0;

while (i <= 5) {
  sum = sum + i;
  i++;
}

console.log("Sum is", sum);
`,
    },
  ],
};

export function defaultCode(language) {
  const list = MOVIE_SAMPLES[language];
  return list && list.length ? list[0].code : "";
}
